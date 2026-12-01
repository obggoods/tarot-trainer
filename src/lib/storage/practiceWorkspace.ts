import { practiceCategories } from "../../data/practiceQuestions";
import { defaultEvaluationInstructions, hasReading, practiceModes, spreads, type ReadingSession } from "../tarot/practice";
import { getCardMeta } from "../tarot/getCardMeta";

export const practiceStorageKey = "tarot_trainer_practice_v2";

export type PracticeWorkspace = {
  version: 1;
  active: ReadingSession;
  saved: ReadingSession[];
  instructions: string;
};

type StorageAccess = Pick<Storage, "getItem" | "setItem">;

export function createWorkspace(active: ReadingSession): PracticeWorkspace {
  return { version: 1, active, saved: [], instructions: defaultEvaluationInstructions };
}

export function switchSession(workspace: PracticeWorkspace, active: ReadingSession): PracticeWorkspace {
  if (active.id === workspace.active.id) return workspace;
  const saved = workspace.saved.filter(({ id }) => id !== active.id && id !== workspace.active.id);
  if (hasReading(workspace.active) || workspace.active.options.mode === "free") saved.unshift(workspace.active);
  return { ...workspace, active, saved };
}

export function loadWorkspace(storage?: StorageAccess): PracticeWorkspace | null {
  try {
    const raw = (storage ?? window.localStorage).getItem(practiceStorageKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PracticeWorkspace> | null;
    if (value?.version !== 1 || !isSession(value.active) || !Array.isArray(value.saved) || typeof value.instructions !== "string") return null;
    return { version: 1, active: value.active, saved: value.saved.filter(isSession), instructions: value.instructions };
  } catch {
    return null;
  }
}

export function saveWorkspace(workspace: PracticeWorkspace, storage?: StorageAccess): boolean {
  try {
    (storage ?? window.localStorage).setItem(practiceStorageKey, JSON.stringify(workspace));
    return true;
  } catch {
    return false;
  }
}

function isSession(value: unknown): value is ReadingSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<ReadingSession>;
  const { id, createdAt, options, question, spread, cards, synthesis, integrated } = session;
  return typeof id === "string" && typeof createdAt === "string" && Number.isFinite(Date.parse(createdAt))
    && !!options && owns(practiceModes, options.mode)
    && (options.category === "any" || owns(practiceCategories, options.category))
    && ["any", "beginner", "intermediate", "advanced"].includes(options.difficulty)
    && (options.spread === "any-three" || owns(spreads, options.spread))
    && (options.directions === "mixed" || options.directions === "upright")
    && typeof options.focusCard === "string" && ["random", "upright", "reversed"].includes(options.focusDirection)
    && !!question && owns(practiceCategories, question.category)
    && typeof question.id === "string" && typeof question.text === "string" && !!question.persona
    && [question.persona.age, question.persona.background, question.persona.concern].every((item) => typeof item === "string")
    && (!question.focus || (typeof question.focus.cardId === "string"
      && ["upright", "reversed"].includes(question.focus.orientation)
      && (!question.focus.hints || [question.focus.hints.focus, question.focus.hints.traditionalClue, question.focus.hints.applicationGuide]
        .every((item) => typeof item === "string"))))
    && !!spread && owns(spreads, spread) && Array.isArray(cards) && cards.length === spreads[spread].positions.length
    && cards.every((card) => card && typeof card.cardId === "string" && !!getCardMeta(card.cardId)
      && (card.orientation === "upright" || card.orientation === "reversed") && typeof card.text === "string")
    && new Set(cards.map(({ cardId }) => cardId)).size === cards.length
    && typeof synthesis === "string" && typeof integrated === "boolean";
}

function owns(value: object, key: unknown) {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(value, key);
}
