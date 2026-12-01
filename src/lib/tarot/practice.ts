import { practiceCategories, practiceQuestions, type PracticeCategory, type PracticeDifficulty, type PracticeQuestion, type QuestionKind } from "../../data/practiceQuestions";
import type { Orientation } from "../../types/tarot";
import { getCardMeta, tarotManifest } from "./getCardMeta";

export const spreads = {
  one: { label: "1카드", positions: ["질문의 핵심"] },
  timeline: { label: "과거 / 현재 / 미래", positions: ["과거", "현재", "미래"] },
  obstacle: { label: "현재 상황 / 장애물 / 조언", positions: ["현재 상황", "장애물", "조언"] },
  relationship: { label: "나의 마음 / 상대의 마음 / 관계 흐름", positions: ["나의 마음", "상대의 마음", "관계 흐름"] },
  choice: { label: "선택 A / 선택 B / 조언", positions: ["선택 A", "선택 B", "조언"] },
  hidden: { label: "표면 상황 / 숨겨진 요인 / 핵심 과제", positions: ["표면 상황", "숨겨진 요인", "핵심 과제"] },
  development: { label: "현재 상황 / 전개 과정 / 예상 결과", positions: ["현재 상황", "전개 과정", "예상 결과"] },
} as const;

export type SpreadId = keyof typeof spreads;
export type PracticeMode = "random" | "focused" | "free";
export type PracticeOptions = {
  mode: PracticeMode;
  category: PracticeCategory | "any";
  difficulty: PracticeDifficulty | "any";
  spread: SpreadId | "any-three";
  directions: "mixed" | "upright";
  focusCard: string;
  focusDirection: Orientation | "random";
};

export type ReadingCard = { cardId: string; orientation: Orientation; text: string };
export type ReadingSession = {
  id: string;
  createdAt: string;
  options: PracticeOptions;
  question: PracticeQuestion;
  spread: SpreadId;
  cards: ReadingCard[];
  synthesis: string;
  integrated: boolean;
};

export const defaultOptions: PracticeOptions = {
  mode: "random", category: "any", difficulty: "any", spread: "one",
  directions: "mixed", focusCard: "", focusDirection: "random",
};

export const deckName = "Rider–Waite–Smith (RWS)";
export const deckCards = Object.values(tarotManifest);
export const orientationLabels: Record<Orientation, string> = { upright: "정방향", reversed: "역방향" };
export const practiceModes = { random: "랜덤 실전 연습", focused: "집중 연습", free: "자유 리딩" };

const compatibleThreeCards: Record<QuestionKind, SpreadId[]> = {
  current: ["obstacle", "hidden"],
  flow: ["timeline", "obstacle", "development"],
  relationship: ["relationship", "obstacle", "hidden", "development"],
  choice: ["choice", "obstacle"],
  caution: ["obstacle", "hidden"],
  advice: ["obstacle", "hidden"],
  reflection: ["obstacle", "hidden"],
};

type Random = () => number;
type Focus = { cardId: string; orientation: Orientation };
export type FreeReadingInput = { category: PracticeCategory; background: string; question: string; cards: Omit<ReadingCard, "text">[] };

export function questionsForOptions(options: PracticeOptions, focus?: Focus) {
  return practiceQuestions.filter((question) => {
    if (options.category !== "any" && options.category !== question.category) return false;
    if (options.difficulty !== "any" && options.difficulty !== question.difficulty) return false;
    if (options.spread !== "one" && options.spread !== "any-three" && !compatibleThreeCards[question.kind].includes(options.spread)) return false;
    return !question.focus || (focus?.cardId === question.focus.cardId && focus.orientation === question.focus.orientation);
  });
}

export function createPracticeSession(options: PracticeOptions, recentQuestionIds: readonly string[] = [], random: Random = Math.random): ReadingSession {
  if (options.mode === "free") throw new Error("자유 리딩의 질문과 카드를 입력해 주세요.");
  let focus: Focus | undefined;
  if (options.mode === "focused") {
    const cardId = getCardMeta(options.focusCard)?.card_id;
    if (!cardId) throw new Error("집중 연습할 카드를 선택해 주세요.");
    const directions: Orientation[] = options.focusDirection === "random" ? ["upright", "reversed"] : [options.focusDirection];
    const eligibleDirections = directions.filter((orientation) => questionsForOptions(options, { cardId, orientation }).length > 0);
    if (eligibleDirections.length > 0) focus = { cardId, orientation: pick(eligibleDirections, random) };
  }

  const eligible = options.mode === "focused" && !focus ? [] : questionsForOptions(options, focus);
  if (eligible.length === 0) throw new Error("이 조건에 맞는 질문이 없습니다. 분야, 난이도 또는 배열을 바꿔 주세요.");
  const seen = new Set(recentQuestionIds);
  const unseen = eligible.filter(({ id }) => !seen.has(id));
  const questions = unseen.length > 0 ? unseen : eligible;
  const category = options.category === "any" ? pick([...new Set(questions.map((question) => question.category))], random) : options.category;
  const question = pick(questions.filter((item) => item.category === category), random);
  const spread = options.spread === "any-three" ? pick(compatibleThreeCards[question.kind], random) : options.spread;
  const remaining = deckCards.filter(({ card_id }) => card_id !== focus?.cardId);
  const cards: ReadingCard[] = spreads[spread].positions.map((_, index) => {
    if (index === 0 && focus) return { ...focus, text: "" };
    const [card] = remaining.splice(Math.floor(random() * remaining.length), 1);
    return { cardId: card.card_id, orientation: drawDirection(options.directions, random), text: "" };
  });
  return makeSession(options, question, spread, cards);
}

export function createFreeSession(options: PracticeOptions, input: FreeReadingInput): ReadingSession {
  const spread = options.spread === "any-three" ? "obstacle" : options.spread;
  if (!input.question.trim()) throw new Error("상담 질문을 입력해 주세요.");
  if (input.cards.length !== spreads[spread].positions.length || input.cards.some(({ cardId }) => !getCardMeta(cardId))) {
    throw new Error("모든 위치의 카드를 선택해 주세요.");
  }
  if (input.cards.some(({ orientation }) => orientation !== "upright" && orientation !== "reversed")) {
    throw new Error("모든 카드의 방향을 선택해 주세요.");
  }
  const cards = input.cards.map(({ cardId, orientation }): ReadingCard => ({
    cardId: getCardMeta(cardId)!.card_id, orientation, text: "",
  }));
  if (new Set(cards.map(({ cardId }) => cardId)).size !== cards.length) {
    throw new Error("같은 카드를 한 배열에서 두 번 선택할 수 없습니다.");
  }
  return makeSession({ ...options, mode: "free" }, {
    id: "free", kind: "current", category: input.category, difficulty: "beginner",
    text: input.question.trim(), persona: { age: "", background: input.background.trim(), concern: "" },
  }, spread, cards);
}

export function hasReading(session: ReadingSession) {
  return Boolean(session.synthesis.trim() || session.cards.some(({ text }) => text.trim()));
}

function makeSession(options: PracticeOptions, question: PracticeQuestion, spread: SpreadId, cards: ReadingCard[]): ReadingSession {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return { id, createdAt: new Date().toISOString(), options, question, spread, cards, synthesis: "", integrated: false };
}

function drawDirection(mode: PracticeOptions["directions"], random: Random): Orientation {
  return mode === "upright" || random() < 0.5 ? "upright" : "reversed";
}

function pick<T>(items: readonly T[], random: Random) {
  return items[Math.floor(random() * items.length)];
}

export const defaultEvaluationInstructions = [
  "Rider–Waite–Smith 계열의 정통 해석을 기준으로 평가해 주세요.",
  "카드의 의미와 이미지·상징, 정·역방향, 상담 질문과 배열 위치를 함께 고려해 주세요.",
  "제가 쓴 실제 답변을 인용해 정확한 부분, 보완할 부분, 잘못 해석한 부분을 구분해 주세요.",
  "정통적으로 타당한 대안 해석을 인정하고 특정 키워드의 유무로 정오를 판단하지 말아 주세요.",
  "정통 카드 해석과 현실 적용을 구분하고, 역방향은 정방향의 단순한 반대로 읽지 말아 주세요.",
  "여러 카드가 있다면 카드끼리 어떻게 연결되고 전체 흐름을 어떻게 만드는지도 평가해 주세요.",
  "근거 없는 비약과 과도한 단정을 구체적으로 짚어 주세요.",
  "정확한 교정을 우선하고, 개선된 모범 리딩과 다음 연습에서 살필 포인트를 제시해 주세요.",
].join("\n");

export function formatReading(session: ReadingSession, instructions?: string) {
  const { question, spread } = session;
  const hasCardText = session.cards.some(({ text }) => text.trim());
  const lines = [
    `사용 덱: ${deckName}`,
    `상담 분야: ${practiceCategories[question.category]}`,
    `내담자 상황: ${[question.persona.age, question.persona.background, question.persona.concern].filter(Boolean).join(" / ") || "(입력 없음)"}`,
    `상담 질문: ${question.text}`,
    `스프레드: ${spread === "one" ? "1카드" : `3카드 · ${spreads[spread].label}`}`,
    "",
    hasCardText ? "카드별 리딩" : "카드 배치",
    ...session.cards.map(({ cardId, orientation, text }, index) => {
      const placement = `${index + 1}. ${spreads[spread].positions[index]} · ${getCardMeta(cardId)?.name_ko ?? cardId} (${orientationLabels[orientation]})`;
      return text.trim() ? `${placement}\n${text}` : placement;
    }),
    "",
    "종합 리딩",
    session.synthesis.trim() ? session.synthesis : "(작성 없음)",
  ];
  if (instructions !== undefined) lines.push("", "ChatGPT 평가 지침", instructions.trim() ? instructions : defaultEvaluationInstructions);
  return lines.join("\n");
}
