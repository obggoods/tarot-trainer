import { createEvaluationProvider } from "./evaluationProvider";
import { buildSemanticEvaluationPrompt, SEMANTIC_PROMPT_VERSION } from "../src/lib/ai/prompt/semanticEvaluationPrompt";
import { formatSemanticEvaluation, parseSemanticEvaluation } from "../src/lib/ai/semanticEvaluation";
import { profilePrompt, type AiTokenUsage } from "../src/lib/ai/tokenUsage";
import type { AiEvaluationResult, AiProvider } from "../src/lib/ai/types";
import { getCard, getCardMeaning } from "../src/lib/tarot/getCard";
import type { TarotQuestion } from "../src/types";

const MAX_ATTEMPTS = 3;

export async function evaluateReading(problem: TarotQuestion, answer: string, requestedProvider?: AiProvider): Promise<AiEvaluationResult> {
  const provider = createEvaluationProvider(requestedProvider);
  const input = {
    card: getCard(problem.card_id),
    meaning: getCardMeaning(problem.card_id, problem.orientation),
    question: problem,
    userAnswer: answer,
  };
  const { system, user, knowledge } = buildSemanticEvaluationPrompt(input);
  let usage: AiTokenUsage | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const response = await provider.complete({
      system: attempt === 1 ? system : system + "\nThe evaluation did not pass validation. Check the JSON fields, every exact quote and the points before returning it.",
      user,
    });
    usage = addUsage(usage, response.usage);
    const result = parseSemanticEvaluation(response.content, answer, knowledge);
    if (!result) continue;

    return {
      ...formatSemanticEvaluation(result, input, SEMANTIC_PROMPT_VERSION),
      usage,
      promptProfile: profilePrompt(system + "\n" + user),
    };
  }

  throw new Error("AI evaluation did not pass validation.");
}

function addUsage(total: AiTokenUsage | null, next: AiTokenUsage): AiTokenUsage {
  if (!total) return next;
  const add = (a: number | null | undefined, b: number | null | undefined) => a == null || b == null ? null : a + b;
  return {
    ...next,
    inputTokens: add(total.inputTokens, next.inputTokens),
    outputTokens: add(total.outputTokens, next.outputTokens),
    totalTokens: add(total.totalTokens, next.totalTokens),
    cachedInputTokens: add(total.cachedInputTokens, next.cachedInputTokens),
    reasoningTokens: add(total.reasoningTokens, next.reasoningTokens),
  };
}
