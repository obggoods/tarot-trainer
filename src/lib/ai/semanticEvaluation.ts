import type { EvaluationAssessment, EvaluationDeduction, EvaluationResult } from "../../types/tarot";
import type { CompactEvaluation, EvaluationInput } from "./types";

export const rubricMaximums = {
  traditionalMeaning: 35,
  questionApplication: 25,
  reasoning: 20,
  certaintyControl: 15,
  clarity: 5,
} satisfies EvaluationAssessment["rubric"];

type Strength = { quote: string; comment: string };
type SemanticEvaluation = {
  strengths: Strength[];
  deductions: EvaluationDeduction[];
  readingFocus: string;
  traditionalReading: string;
  improvedAnswer: string;
};

export function parseSemanticEvaluation(raw: string, answer: string, knowledge: string[]): SemanticEvaluation | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(value) || Object.keys(value).length !== 5) return null;
  const { strengths, deductions, readingFocus, traditionalReading, improvedAnswer } = value;
  if (!isText(readingFocus) || !isText(traditionalReading) || !isText(improvedAnswer)) return null;
  if (!Array.isArray(strengths) || strengths.length > 2 || !Array.isArray(deductions) || deductions.length > 5) return null;
  if (strengths.length === 0 && deductions.length === 0) return null;

  const groundedStrengths: Strength[] = [];
  for (const item of strengths) {
    if (!isRecord(item) || !isText(item.quote) || !answer.includes(item.quote) || !isText(item.comment)) return null;
    groundedStrengths.push({ quote: item.quote, comment: item.comment.trim() });
  }

  const groundedDeductions: EvaluationDeduction[] = [];
  const seen = new Set<string>();
  for (const item of deductions) {
    if (!isRecord(item)) return null;
    const { criterion, points, quote, reason, knowledgeQuote } = item;
    if (!isCriterion(criterion) || seen.has(criterion)) return null;
    if (typeof points !== "number" || !Number.isInteger(points) || points < 1 || points > rubricMaximums[criterion]) return null;
    if (!isText(quote) || !answer.includes(quote) || !isText(reason)) return null;
    if (knowledgeQuote !== null && (!isText(knowledgeQuote) || !knowledge.some((reference) => reference.includes(knowledgeQuote)))) return null;
    if (criterion === "traditionalMeaning" && knowledgeQuote === null) return null;
    seen.add(criterion);
    groundedDeductions.push({ criterion, points, quote, reason: reason.trim(), knowledgeQuote });
  }

  return {
    strengths: groundedStrengths,
    deductions: groundedDeductions,
    readingFocus: readingFocus.trim(),
    traditionalReading: traditionalReading.trim(),
    improvedAnswer: improvedAnswer.trim(),
  };
}

export function formatSemanticEvaluation(result: SemanticEvaluation, input: EvaluationInput, promptVersion: string): {
  evaluation: EvaluationResult;
  compactEvaluation: CompactEvaluation;
} {
  const rubric = { ...rubricMaximums };
  for (const deduction of result.deductions) rubric[deduction.criterion] -= deduction.points;
  const score = Object.values(rubric).reduce((total, points) => total + points, 0);
  const grade = score >= 80 ? "correct" : score >= 50 ? "partial" : "incorrect";
  const strengths = result.strengths.map(({ quote, comment }) => `“${quote}” — ${comment}`);
  const improvements = result.deductions.map(({ quote, reason }) => `“${quote}” — ${reason}`);
  const priority = [...result.deductions].sort((left, right) => right.points - left.points)[0];
  const wrongNote = priority ? `“${priority.quote}” — ${priority.reason}` : "이번 답변에서 감점할 부분은 없었습니다.";
  const compactEvaluation = {
    strengths: strengths.join("\n") || "이번 답변에서 충분히 뒷받침된 해석은 찾기 어려웠습니다.",
    improvements: improvements.join("\n") || wrongNote,
    traditionalReading: result.traditionalReading,
    improvedAnswer: result.improvedAnswer,
  };

  return {
    compactEvaluation,
    evaluation: {
      score,
      grade,
      assessment: { rubric, deductions: result.deductions },
      rubric: {
        traditionalMeaning: scaleForLegacy(rubric.traditionalMeaning, "traditionalMeaning"),
        questionApplication: scaleForLegacy(rubric.questionApplication, "questionApplication"),
        practicalApplication: scaleForLegacy(rubric.reasoning, "reasoning"),
        certaintyControl: scaleForLegacy(rubric.certaintyControl, "certaintyControl"),
        counselingExpression: rubric.clarity,
      },
      interpretation_graph: {
        card: input.card.meta.name_ko,
        orientation: input.question.orientation,
        traditional_meanings: input.meaning.keywords,
        question_focus: input.question.question,
        selected_meanings: [result.readingFocus],
        rejected_meanings: [],
        reasoning_bridge: result.traditionalReading,
        counseling_sentence: result.improvedAnswer,
      },
      strengths,
      missing_points: improvements,
      traditional_correction: result.traditionalReading,
      sample_answer: result.improvedAnswer,
      model_answer: result.improvedAnswer,
      missed_key_points: improvements,
      differences: improvements,
      wrong_note: wrongNote,
      next_reading_tip: priority?.reason ?? "",
      promptVersion,
    },
  };
}

function scaleForLegacy(points: number, criterion: EvaluationDeduction["criterion"]) {
  return Math.round((points / rubricMaximums[criterion]) * 5);
}

function isCriterion(value: unknown): value is EvaluationDeduction["criterion"] {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(rubricMaximums, value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
