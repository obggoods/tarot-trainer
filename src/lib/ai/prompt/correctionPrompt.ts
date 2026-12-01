import type { AnalysisResult, EvaluationInput } from "../types";
import type { ConceptGraphResolution } from "../../tarot/conceptGraphResolver";
import { buildThinkingGuide, formatThinkingGuideForPrompt } from "../../tarot/thinking/buildThinkingGuide";

export const CORRECTION_PROMPT_VERSION = "v1.6.0-compact-evaluation";

export function buildCorrectionPrompt(input: EvaluationInput, analysis: AnalysisResult, graph: ConceptGraphResolution) {
  const thinkingGuide = buildThinkingGuide({
    cardId: input.card.meta.card_id,
    orientation: input.question.orientation,
    category: input.question.category,
  });

  return [
    "SYSTEM",
    "You are an expert Rider-Waite tarot teacher.",
    "Evaluate the user's answer before explaining the card.",
    "Return JSON only. No markdown, headings, prose outside JSON, or code fences.",
    "",
    "LANGUAGE RULE",
    "- Follow instructions in English.",
    "- All JSON values must be Korean only.",
    "",
    "TASK",
    "- Return exactly four string fields: strengths, improvements, traditionalReading, improvedAnswer.",
    "- strengths: identify at most two correct points, using at least one concrete phrase or interpretation actually present in the user answer.",
    "- improvements: identify at most two missing or excessive interpretations actually tied to the user answer. Do not give generic praise.",
    "- traditionalReading: write three to five sentences that answer the question directly using the card's traditional meaning and position.",
    "- improvedAnswer: write three to five natural Korean sentences a student can use in an actual reading.",
    "- Do not repeat the same content across the four fields.",
    "- Do not copy graph wording. Use graph and thinking guide only as background for a question-first reading.",
    "- Do not expose internal labels, variable names, checklist names, rubric names, or placeholders.",
    "- Do not list every possible card meaning. Select only meanings relevant to this question.",
    "",
    "STRICT JSON FORMAT",
    "- Output exactly one JSON object with exactly these keys: strengths, improvements, traditionalReading, improvedAnswer.",
    "- Every value must be a non-empty string.",
    "",
    "[CARD]",
    `card_id: ${input.card.meta.card_id}`,
    `name_ko: ${input.card.meta.name_ko}`,
    `orientation: ${input.question.orientation}`,
    "",
    ...buildThinkingGuideBlock(thinkingGuide),
    "",
    "[QUESTION]",
    `category: ${input.question.category}`,
    `position: ${input.question.position}`,
    `question: ${input.question.question}`,
    `querent_concern: ${input.question.persona.concern}`,
    "",
    "[GRAPH PAYLOAD]",
    `traditional_meanings: ${[...input.meaning.must_include, ...input.meaning.keywords].slice(0, 8).join(", ")}`,
    `primary_concepts: ${graph.primaryConcepts.map((concept) => `${concept.name_ko}(${concept.id})`).join(", ")}`,
    `secondary_concepts: ${graph.secondaryConcepts.map((concept) => `${concept.name_ko}(${concept.id})`).join(", ")}`,
    `reasoning_path: ${graph.reasoningPath.join(" -> ")}`,
    `recommended_checks: ${graph.recommendedChecks.slice(0, 5).join(", ")}`,
    "",
    "[CODE ANALYSIS]",
    `selectedMeaning: ${analysis.selectedMeaning}`,
    `realWorldIssue: ${analysis.realWorldIssue}`,
    `specificRisk: ${analysis.specificRisk}`,
    "",
    "[USER ANSWER]",
    input.userAnswer,
    "",
    `Prompt version: ${CORRECTION_PROMPT_VERSION}`,
    "",
    "Return only this JSON:",
    JSON.stringify({ strengths: "...", improvements: "...", traditionalReading: "...", improvedAnswer: "..." }, null, 2),
  ].join("\n");
}

function buildThinkingGuideBlock(thinkingGuide: ReturnType<typeof buildThinkingGuide>) {
  if (!thinkingGuide) return [];

  return [
    "[THINKING GUIDE]",
    "Use this guide only as background. Do not copy it mechanically or treat it as the final answer.",
    formatThinkingGuideForPrompt(thinkingGuide),
  ];
}
