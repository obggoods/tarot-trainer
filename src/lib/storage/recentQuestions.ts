const RECENT_QUESTION_IDS_STORAGE_KEY = "tarot_trainer_recent_question_ids";

export function loadRecentQuestionIds(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_QUESTION_IDS_STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function saveRecentQuestionId(questionId: string, availableQuestionIds: string[]): void {
  const available = new Set(availableQuestionIds);
  const recent = [...loadRecentQuestionIds().filter((id) => available.has(id) && id !== questionId), questionId];
  localStorage.setItem(RECENT_QUESTION_IDS_STORAGE_KEY, JSON.stringify(recent.length >= available.size ? [questionId] : recent));
}
