import { evaluateWithMock } from "./mockEvaluator";
import { sanitizeEvaluationForDisplay } from "./evaluationSanitizer";
import { evaluateWithServer } from "./serverEvaluator";
import type { AiEvaluationResult, AiProvider, EvaluationInput } from "./types";

export async function evaluateAnswer(input: EvaluationInput, provider?: AiProvider): Promise<AiEvaluationResult> {
  if (shouldUseMock()) {
    const evaluation = sanitizeEvaluationForDisplay(evaluateWithMock(input));
    return { evaluation, compactEvaluation: null, usage: null, promptProfile: null };
  }

  try {
    const result = await evaluateWithServer(input, provider);
    return result.evaluation.assessment ? result : { ...result, evaluation: sanitizeEvaluationForDisplay(result.evaluation) };
  } catch (error) {
    console.warn("AI evaluator failed.", error instanceof Error ? error.message : "unknown error");
    throw error;
  }
}

function shouldUseMock() {
  return import.meta.env.VITE_USE_MOCK !== "false";
}
