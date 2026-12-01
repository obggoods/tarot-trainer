import type { WrongNote } from "../../types/tarot";

export const WRONG_NOTES_STORAGE_KEY = "tarot_trainer_wrong_notes";

export function loadWrongNotes(): WrongNote[] {
  const raw = localStorage.getItem(WRONG_NOTES_STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
