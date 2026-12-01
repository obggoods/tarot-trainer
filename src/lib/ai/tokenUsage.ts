export type AiTokenUsage = {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  cachedInputTokens?: number | null;
  reasoningTokens?: number | null;
  provider: string;
  model: string;
};

export type PromptSection = { chars: number; estimatedTokens: number };
export type PromptSectionProfile = {
  systemInstruction: PromptSection;
  evaluationRules: PromptSection;
  cardData: PromptSection;
  question: PromptSection;
  userAnswer: PromptSection;
  other: PromptSection;
};

export function profilePrompt(prompt: string): PromptSectionProfile {
  const graphStart = prompt.indexOf("[GRAPH PAYLOAD]");
  const answerStart = prompt.indexOf("[USER ANSWER]");
  const sections = Object.fromEntries([
    ["systemInstruction", between(prompt, 0, prompt.indexOf("TASK"))],
    ["evaluationRules", between(prompt, prompt.indexOf("TASK"), prompt.indexOf("[CARD]"))],
    ["cardData", between(prompt, prompt.indexOf("[CARD]"), prompt.indexOf("[QUESTION]"))],
    ["question", between(prompt, prompt.indexOf("[QUESTION]"), graphStart >= 0 ? graphStart : answerStart)],
    ["userAnswer", between(prompt, answerStart, prompt.indexOf("FINAL STYLE RULE", answerStart))],
  ] as const) as Record<string, PromptSection>;
  const known = Object.values(sections).reduce((sum, section) => sum + section.chars, 0);
  return { ...sections, other: measure(Math.max(0, prompt.length - known)) } as PromptSectionProfile;
}

function between(value: string, start: number, end: number) {
  return measure(value.slice(start >= 0 ? start : 0, end >= 0 ? end : value.length).length);
}

function measure(chars: number): PromptSection {
  return { chars, estimatedTokens: Math.ceil(chars / 3) };
}
