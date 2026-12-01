import { allMeaningCardIds } from "./meanings/allMeanings";
import type { TarotQuestion, TarotQuestionStatus, TarotQuestionType } from "../../types/tarot";

export const questionTypes: TarotQuestionType[] = ["current_state", "flow", "strength", "caution", "advice", "relationship", "business", "money", "action"];
const statuses: TarotQuestionStatus[] = ["draft", "reviewed", "approved"];

export function validateTarotQuestions(questions: TarotQuestion[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const duplicates = new Set<string>();
  for (const item of questions) {
    const label = item.question_id || "(missing id)";
    if (!item.question_id || !item.card_id || !item.orientation || !item.category || !item.question || !item.persona) errors.push(`${label}: missing required field`);
    if (!allMeaningCardIds.includes(item.card_id)) errors.push(`${label}: unknown card_id ${item.card_id}`);
    if (item.orientation !== "upright" && item.orientation !== "reversed") errors.push(`${label}: invalid orientation`);
    if (ids.has(item.question_id)) errors.push(`${label}: duplicate question_id`);
    ids.add(item.question_id);
    if (item.question_type && !questionTypes.includes(item.question_type)) errors.push(`${label}: invalid question_type`);
    if (!item.status) errors.push(`${label}: missing status`);
    else if (!statuses.includes(item.status)) errors.push(`${label}: invalid status`);
    const length = item.question.trim().length;
    if (length < 12 || length > 160) errors.push(`${label}: question length must be 12-160`);
    if (!/[?？]$/.test(item.question.trim())) errors.push(`${label}: question must end with ?`);
    const duplicateKey = `${item.card_id}|${item.orientation}|${item.question_type ?? ""}|${item.question.trim().replace(/\s+/g, " ")}`;
    if (duplicates.has(duplicateKey)) errors.push(`${label}: duplicate question text in card/orientation/type`);
    duplicates.add(duplicateKey);
  }
  return errors;
}
