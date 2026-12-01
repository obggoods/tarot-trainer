import type { AiEvaluationResult, AiProvider, EvaluationInput } from "./types";
import type { EvaluationResult } from "../../types/tarot";

export async function evaluateWithServer(input: EvaluationInput, provider?: AiProvider): Promise<AiEvaluationResult> {
  const response = await fetch("/api/evaluate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      problem: input.question,
      answer: input.userAnswer,
      provider,
    }),
  });

  const payload = (await response.json().catch(() => null)) as { ok?: boolean; evaluation?: EvaluationResult; compactEvaluation?: AiEvaluationResult["compactEvaluation"]; usage?: AiEvaluationResult["usage"]; promptProfile?: AiEvaluationResult["promptProfile"]; error?: string } | null;

  if (!response.ok || !payload?.ok || !payload.evaluation || !payload.compactEvaluation) {
    throw new Error(payload?.error ?? `Server evaluation API error: ${response.status}`);
  }

  return { evaluation: payload.evaluation, compactEvaluation: payload.compactEvaluation, usage: payload.usage ?? null, promptProfile: payload.promptProfile ?? null };
}
