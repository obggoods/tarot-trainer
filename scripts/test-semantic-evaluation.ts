import assert from "node:assert/strict";
import { test } from "node:test";
import handler from "../api/evaluate";
import { app } from "../server/app";
import { parseSemanticEvaluation } from "../src/lib/ai/semanticEvaluation";
import type { AiEvaluationResult } from "../src/lib/ai/types";
import { evaluationCases } from "./fixtures/tarot-evaluation-cases";

const { problem, answer } = evaluationCases.find(({ id }) => id === "S7-accurate")!;
const response = {
  strengths: [{ quote: "두 자루는 남겨 둡니다", comment: "그림의 일부가 남아 있다는 점에서 빠뜨릴 가능성을 짚었어요." }],
  deductions: [{
    criterion: "reasoning",
    points: 6,
    quote: "어떻게 진행 상황을 공유할지",
    reason: "공유가 끊기는 시점을 줄이려면 언제 업데이트할지도 짚어 주세요.",
    knowledgeQuote: null,
  }],
  readingFocus: "혼자 세운 계획과 빠진 정보",
  traditionalReading: "현실적으로 읽어야 합니다. 다섯 자루만 들고 나가는 모습은 계획에서 남겨 둔 일을 확인하라는 신호가 될 수 있어요.",
  improvedAnswer: "둘이 다른 정보를 갖고 있지 않은지 확인하고, 빠진 일과 진행 상황을 언제 공유할지 먼저 합의해 보세요.",
};

test("rejects invalid score, repeated criteria, and ungrounded excerpts", () => {
  const knowledge = ["공개되지 않은 계산"];
  const parse = (value: unknown) => parseSemanticEvaluation(JSON.stringify(value), answer, knowledge);
  const deduction = response.deductions[0];
  assert.ok(parse(response));
  for (const patch of [
    { points: 21 },
    { points: 0 },
    { points: 5.5 },
    { points: "6" },
    { criterion: "toString" },
    { quote: "답변에 없는 내용" },
    { reason: " " },
    { criterion: "traditionalMeaning" },
    { knowledgeQuote: "자료에 없는 내용" },
  ]) {
    assert.equal(parse({ ...response, deductions: [{ ...deduction, ...patch }] }), null);
  }
  assert.ok(parse({ ...response, deductions: [{ ...deduction, criterion: "traditionalMeaning", knowledgeQuote: "않은 계산" }] }));
  assert.equal(parse({ ...response, deductions: [deduction, deduction] }), null);
  assert.equal(parse({ ...response, strengths: [], deductions: [] }), null);
  assert.equal(parse({ ...response, strengths: [{ ...response.strengths[0], quote: "원문에 없는 강점" }] }), null);
  assert.equal(parse({ ...response, totalScore: 100 }), null);
  assert.ok(parse({ ...response, deductions: [] }));
});

test("Hono retries invalid evidence and uses validated points and the same UI and saved correction", async (t) => {
  process.env.AI_PROVIDER = "openai";
  process.env.OPENAI_API_KEY = "test-only";
  process.env.OPENAI_MODEL = "openai-test-model";
  let requests = 0;
  t.mock.method(globalThis, "fetch", async (url: Parameters<typeof fetch>[0], options?: Parameters<typeof fetch>[1]) => {
    requests += 1;
    assert.equal(url, "https://api.openai.com/v1/chat/completions");
    const payload = JSON.parse(String(options?.body));
    assert.equal(payload.model, "openai-test-model");
    assert.equal(payload.max_completion_tokens, 4096);
    assert.equal(payload.messages[0].role, "system");
    assert.ok(payload.messages[1].content.includes(JSON.stringify(answer)));
    assert.ok(!payload.messages[1].content.includes("[GRAPH PAYLOAD]"));
    const value = requests === 1 ? { ...response, deductions: [{ ...response.deductions[0], quote: "잘못된 인용" }] } : response;
    return chatResponse(value);
  });
  const result = await app.request("/api/evaluate", {
    method: "POST",
    body: JSON.stringify({ problem, answer }),
  });
  assert.equal(result.status, 200);
  assert.equal(requests, 2);
  const payload = await result.json() as AiEvaluationResult;
  assert.equal(payload.evaluation.score, 94);
  assert.equal(payload.evaluation.grade, "correct");
  assert.deepEqual(payload.evaluation.assessment?.rubric, {
    traditionalMeaning: 35, questionApplication: 25, reasoning: 14, certaintyControl: 15, clarity: 5,
  });
  assert.deepEqual(payload.evaluation.assessment?.deductions, response.deductions);
  assert.equal(payload.evaluation.traditional_correction, response.traditionalReading);
  assert.equal(payload.compactEvaluation?.traditionalReading, payload.evaluation.traditional_correction);
  assert.equal(payload.compactEvaluation?.improvedAnswer, payload.evaluation.model_answer);
  assert.ok(payload.compactEvaluation?.improvements.includes(response.deductions[0].quote));
  assert.equal(payload.usage?.totalTokens, 68);
});

test("Vercel preserves the DeepSeek route and never returns a score for exhausted validation", async (t) => {
  process.env.DEEPSEEK_API_KEY = "test-only";
  delete process.env.DEEPSEEK_MODEL;
  let valid = true;
  let requests = 0;
  t.mock.method(globalThis, "fetch", async (url: Parameters<typeof fetch>[0], options?: Parameters<typeof fetch>[1]) => {
    requests += 1;
    assert.equal(url, "https://api.deepseek.com/chat/completions");
    const payload = JSON.parse(String(options?.body));
    assert.equal(payload.model, "deepseek-flash");
    assert.equal(payload.thinking.type, "disabled");
    return chatResponse(valid ? response : {});
  });
  const request = { method: "POST", body: { problem, answer, provider: "deepseek" } } as Parameters<typeof handler>[0];
  let status = 0;
  let body: unknown;
  const sink = {
    status(code: number) { status = code; return sink; },
    json(value: unknown) { body = value; },
  };
  const send = () => handler(request, sink as unknown as Parameters<typeof handler>[1]);
  await send();
  assert.equal(status, 200);
  assert.equal((body as AiEvaluationResult).evaluation.score, 94);
  valid = false;
  await send();
  assert.equal(status, 500);
  assert.deepEqual(body, {
    ok: false, error: "AI evaluation did not pass validation.",
    ...(process.env.NODE_ENV === "production" ? {} : { debugSource: "current-server" }),
  });
  assert.equal(requests, 4);
});

test("both Gemini model IDs reach the adapter with a supported thinking level", async (t) => {
  process.env.GEMINI_API_KEY = "test-only";
  const models = ["gemini-3.1-pro-preview", "gemini-3.6-flash"];
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url: Parameters<typeof fetch>[0], options?: Parameters<typeof fetch>[1]) => {
    const model = models[calls++];
    assert.ok(String(url).includes(`models/${model}:generateContent`));
    const payload = JSON.parse(String(options?.body));
    assert.equal(payload.generationConfig.thinkingConfig.thinkingLevel, "LOW");
    assert.equal(payload.generationConfig.responseMimeType, "application/json");
    return Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(response) }] } }],
      usageMetadata: { totalTokenCount: 50 },
      modelVersion: model,
    });
  });
  for (const model of models) {
    process.env.GEMINI_MODEL = model;
    const result = await app.request("/api/evaluate", {
      method: "POST",
      body: JSON.stringify({ problem, answer, provider: "gemini" }),
    });
    assert.equal(result.status, 200);
    assert.equal((await result.json() as AiEvaluationResult).usage?.model, model);
  }
  assert.equal(calls, models.length);
});

function chatResponse(value: unknown) {
  return Response.json({
    choices: [{ message: { content: JSON.stringify(value) } }],
    usage: { prompt_tokens: 20, completion_tokens: 14, total_tokens: 34 },
  });
}
