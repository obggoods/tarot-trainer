import type { CardOrientationMeaning, EvaluationResult, TarotCard, TarotQuestion } from "../../types/tarot";
import type { AiTokenUsage, PromptSectionProfile } from "./tokenUsage";

export type EvaluationInput = {
  card: TarotCard;
  meaning: CardOrientationMeaning;
  question: TarotQuestion;
  userAnswer: string;
};

export type AnalysisResult = {
  questionFocus: string;
  questionArea: string;
  selectedMeaning: string;
  reversalMode: "" | "부족" | "과잉" | "지연" | "왜곡" | "내면화";
  selectedReason: string;
  realWorldIssue: string;
  specificRisk: string;
  concreteChecks: string[];
  clientFacingAdvice: string;
  whyUserAnswerIsInsufficient: string;
  correctPoints: string[];
  missingPoints: string[];
  incorrectPoints: string[];
  thinkingGap: string;
  recommendedAddition: string[];
  commonMisreading: string;
  consultingDirection: string;
  traditionalSummary: string;
  modelAnswerOutline: string;
  score: number;
  grade: "correct" | "partial" | "incorrect";
  rubric: {
    traditionalMeaning: number;
    questionApplication: number;
    counselingExpression: number;
    practicalApplication: number;
    certaintyControl: number;
  };
  avoid_topics: string[];
  avoidTopics: string[];
  selfCheck: PipelineSelfCheck;
};

export type Evaluator = (input: EvaluationInput) => Promise<EvaluationResult> | EvaluationResult;

export type CompactEvaluation = {
  strengths: string;
  improvements: string;
  traditionalReading: string;
  improvedAnswer: string;
};

export type AiProvider = "gemini" | "deepseek" | "openai";

export function isAiProvider(value: unknown): value is AiProvider {
  return value === "gemini" || value === "deepseek" || value === "openai";
}

export type AiEvaluationResult = {
  evaluation: EvaluationResult;
  compactEvaluation: CompactEvaluation | null;
  usage: AiTokenUsage | null;
  promptProfile: PromptSectionProfile | null;
};

export type PipelineSelfCheck = {
  directlyAnswersQuestion?: "YES" | "NO";
  repeatsSameMeaning?: "YES" | "NO";
  onlyRepeatsCardDescription?: "YES" | "NO";
  selectsOneReversalMeaning?: "YES" | "NO";
  selectsOneMeaning?: "YES" | "NO";
  eachParagraphAddsNewInfo?: "YES" | "NO";
  correctsUserThinking?: "YES" | "NO";
  realWorldIssueIsConcrete?: "YES" | "NO";
  specificRiskIsConcrete?: "YES" | "NO";
  hasAtLeastTwoConcreteChecks?: "YES" | "NO";
  traditionalCorrectionHasRealWorldIssue?: "YES" | "NO";
  includesAtLeastTwoConcreteChecks?: "YES" | "NO";
  sampleAnswerIsClientAdvice?: "YES" | "NO";
  modelAnswerDoesNotRepeatCorrection?: "YES" | "NO";
};
