import businessQuestions from "./tarot/questions/business.json";
import careerQuestions from "./tarot/questions/career.json";
import healthQuestions from "./tarot/questions/health.json";
import loveQuestions from "./tarot/questions/love.json";
import moneyQuestions from "./tarot/questions/money.json";
import reunionQuestions from "./tarot/questions/reunion.json";
import generatedQuestions from "./tarot/questions/generated.json";
import type { ConsultationQuestion, TarotQuestion } from "../types/tarot";

export const consultationQuestions: ConsultationQuestion[] = [
  ...loveQuestions,
  ...reunionQuestions,
  ...careerQuestions,
  ...businessQuestions,
  ...moneyQuestions,
  ...healthQuestions,
] as ConsultationQuestion[];

export const tarotQuestions: TarotQuestion[] = generatedQuestions as TarotQuestion[];

export function getRandomTarotQuestion(recentQuestionIds: string[] = []): TarotQuestion | undefined {
  const approved = tarotQuestions.filter((question) => question.status === "approved");
  const unseen = approved.filter((question) => !recentQuestionIds.includes(question.question_id));
  const candidates = unseen.length > 0 ? unseen : approved;
  if (candidates.length === 0) return undefined;
  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index];
}
