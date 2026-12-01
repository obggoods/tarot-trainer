import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import dotenv from "dotenv";
import { evaluateReading } from "../server/evaluate";
import { evaluateWithMock } from "../src/lib/ai/mockEvaluator";
import { rubricMaximums } from "../src/lib/ai/semanticEvaluation";
import type { AiProvider } from "../src/lib/ai/types";
import { getCard, getCardMeaning } from "../src/lib/tarot/getCard";
import { evaluationCases } from "./fixtures/tarot-evaluation-cases";
import reviewData from "./fixtures/tarot-evaluation-review.json";

const reviews: Record<string, { range: number[]; deduct: string[]; review: string }> = reviewData;
const models = {
  "gemini-pro": { provider: "gemini", model: "gemini-3.1-pro-preview" },
  "gemini-flash": { provider: "gemini", model: "gemini-3.6-flash" },
  openai: { provider: "openai" },
  deepseek: { provider: "deepseek" },
} satisfies Record<string, { provider: AiProvider; model?: string }>;
type Lane = keyof typeof models | "legacy";
type CaseResult = {
  id: string;
  run: number;
  score?: number;
  outOfRangeBy?: number;
  missingDeductions?: string[];
  traditionalDeduction?: boolean;
  elapsedMs?: number;
  error?: string;
};

const args = process.argv.slice(2);
const blindFile = args.find((arg) => arg.startsWith("--blind="))?.slice(8);
if (blindFile) {
  const report = JSON.parse(readFileSync(blindFile, "utf8").replace(/^\uFEFF/, "")) as { results: Array<{ rows?: Array<CaseResult & {
    reviewId?: string;
    assessment?: unknown;
    feedback?: unknown;
  }> }> };
  const shuffled = report.results.flatMap(({ rows }) => rows ?? [])
    .filter(({ reviewId, feedback }) => reviewId && feedback)
    .sort((left, right) => left.reviewId!.localeCompare(right.reviewId!));
  console.log(JSON.stringify(shuffled.map(({ reviewId, id, score, assessment, feedback }) => ({
    reviewId, id, score, assessment, feedback,
  })), null, 2));
  process.exit(0);
}

const requested = args.filter((arg) => !arg.startsWith("--"));
const lanes = requested.length ? requested : ["legacy"];
const repeat = Number(args.find((arg) => arg.startsWith("--repeat="))?.slice(9) ?? 1);
const filter = args.find((arg) => arg.startsWith("--case="))?.slice(7) ?? "";
const jobs = Number(args.find((arg) => arg.startsWith("--jobs="))?.slice(7) ?? 1);
const outputPath = args.find((arg) => arg.startsWith("--output="))?.slice(9);
assert.ok(lanes.every((lane) => lane === "legacy" || Object.prototype.hasOwnProperty.call(models, lane)), "Use legacy, gemini-pro, gemini-flash, openai or deepseek.");
assert.ok(Number.isSafeInteger(repeat) && repeat > 0, "--repeat must be a positive integer.");
assert.ok(Number.isSafeInteger(jobs) && jobs > 0, "--jobs must be a positive integer.");
assert.equal(evaluationCases.length, Object.keys(reviews).length);
assert.equal(new Set(evaluationCases.map(({ problem }) => problem.card_id)).size, 5);
for (const { id } of evaluationCases) {
  const reference = reviews[id];
  assert.ok(reference && reference.range.length === 2 && reference.range[0] >= 0 && reference.range[0] <= reference.range[1] && reference.range[1] <= 100, id);
  assert.ok(reference.review && reference.deduct.every((key) => Object.hasOwn(rubricMaximums, key)), id);
}
const cases = evaluationCases.filter(({ id }) => id.startsWith(filter));
assert.ok(cases.length, "No matches for --case.");
dotenv.config({ path: ".env.local" });
dotenv.config();

const results: Array<{ lane: Lane; status: "complete" | "skipped" | "failed"; summary?: ReturnType<typeof summarize>; rows?: CaseResult[]; reason?: string }> = [];
const report = { caseCount: cases.length, repeat, results };
for (const lane of [...new Set(lanes as Lane[])]) {
  if (lane === "legacy") {
    const rows = cases.map(({ id, problem, answer }) => {
      const result = evaluateWithMock({
        card: getCard(problem.card_id),
        meaning: getCardMeaning(problem.card_id, problem.orientation),
        question: problem,
        userAnswer: answer,
      });
      return { id, run: 1, ...checkScore(id, result.score), promptVersion: result.promptVersion };
    });
    record({ lane, status: "complete", summary: summarize(rows, false), rows });
    continue;
  }

  const selection: { provider: AiProvider; model?: string } = models[lane];
  const prefix = selection.provider.toUpperCase();
  const keyName = `${prefix}_API_KEY`;
  const modelName = `${prefix}_MODEL`;
  const originalModel = process.env[modelName];
  if (!process.env[keyName]?.trim() || (lane === "openai" && !originalModel?.trim())) {
    record({ lane, status: "skipped", reason: `Configure ${keyName}${lane === "openai" ? ` and ${modelName}` : ""}.` });
    continue;
  }
  if (selection.model) process.env[modelName] = selection.model;
  try {
    const rows = [];
    for (let run = 1; run <= repeat; run += 1) {
      for (let offset = 0; offset < cases.length; offset += jobs) {
        const batch = cases.slice(offset, offset + jobs);
        rows.push(...await Promise.all(batch.map((item) => evaluateCase(item, selection.provider, run))));
      }
    }
    const summary = summarize(rows, true);
    record({ lane, status: summary.evaluated > 0 ? "complete" : "failed", summary, rows });
  } finally {
    if (originalModel === undefined) delete process.env[modelName];
    else process.env[modelName] = originalModel;
  }
}

console.log(JSON.stringify(report, null, 2));

function record(result: (typeof results)[number]) {
  results.push(result);
  if (outputPath) writeFileSync(outputPath, JSON.stringify(report, null, 2) + "\n");
}

async function evaluateCase({ id, problem, answer }: (typeof evaluationCases)[number], provider: AiProvider, run: number) {
  const start = Date.now();
  try {
    const { evaluation, compactEvaluation, usage } = await evaluateReading(problem, answer, provider);
    assert.ok(evaluation.assessment);
    const deductions = new Set<string>(evaluation.assessment.deductions.map(({ criterion }) => criterion));
    return {
      id,
      run,
      reviewId: randomUUID(),
      ...checkScore(id, evaluation.score),
      missingDeductions: reviews[id].deduct.filter((criterion) => !deductions.has(criterion)),
      traditionalDeduction: deductions.has("traditionalMeaning"),
      promptVersion: evaluation.promptVersion,
      elapsedMs: Date.now() - start,
      usage,
      assessment: evaluation.assessment,
      feedback: compactEvaluation,
    };
  } catch (error) {
    return { id, run, elapsedMs: Date.now() - start, error: error instanceof Error ? error.message : String(error) };
  }
}

function checkScore(id: string, score: number) {
  const [min, max] = reviews[id].range;
  return { score, outOfRangeBy: Math.max(0, min - score, score - max) };
}

function summarize(rows: CaseResult[], semantic: boolean) {
  const valid = rows.filter((row) => row.score !== undefined);
  const scored = new Map(valid.map(({ id, run, score }) => [`${run}:${id}`, score!]));
  const pairs = valid.filter(({ id }) => id.endsWith("-accurate")).flatMap(({ id, run, score }) => (
    ["misreading", "keywords"].flatMap((kind) => {
      const key = `${run}:${id.replace(/accurate$/, kind)}`;
      return scored.has(key) ? [score! > scored.get(key)!] : [];
    })
  ));
  const alternatives = valid.filter(({ id }) => /-(alternative|reverse-[ab])$/.test(id));
  const latencies = valid.flatMap(({ elapsedMs }) => elapsedMs === undefined ? [] : [elapsedMs]).sort((a, b) => a - b);
  const feedbackScores = [...new Set(valid.map(({ id }) => id))].map((id) => valid.filter((row) => row.id === id).map(({ score }) => score!));
  const repeatedScoreSpread = feedbackScores.filter((scores) => scores.length > 1).map((scores) => Math.max(...scores) - Math.min(...scores));
  return {
    evaluated: valid.length,
    errors: rows.length - valid.length,
    validationErrors: rows.filter(({ error }) => error === "AI evaluation did not pass validation.").length,
    inRange: valid.filter(({ outOfRangeBy }) => outOfRangeBy === 0).length,
    outOfRangeMeanError: valid.length ? valid.reduce((sum, { outOfRangeBy }) => sum + (outOfRangeBy ?? 0), 0) / valid.length : null,
    highScoringMisreadings: valid.filter(({ id, score }) => id.endsWith("-misreading") && score! >= 80).length,
    highScoringKeywords: valid.filter(({ id, score }) => id.endsWith("-keywords") && score! >= 80).length,
    pairsInExpectedOrder: pairs.filter(Boolean).length,
    pairsCompared: pairs.length,
    alternativesBelowRange: alternatives.filter(({ id, score }) => score! < reviews[id].range[0]).length,
    alternativeTraditionalDeductions: semantic ? alternatives.filter(({ traditionalDeduction }) => traditionalDeduction).length : null,
    expectedCriterionMatches: semantic ? valid.filter(({ missingDeductions }) => missingDeductions?.length === 0).length : null,
    p50Ms: latencies.length ? latencies[Math.ceil(latencies.length / 2) - 1] : null,
    p95Ms: latencies.length ? latencies[Math.ceil(latencies.length * 0.95) - 1] : null,
    maxRepeatedScoreSpread: repeatedScoreSpread.length ? Math.max(...repeatedScoreSpread) : null,
  };
}
