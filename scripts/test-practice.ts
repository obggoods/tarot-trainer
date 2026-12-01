import assert from "node:assert/strict";
import { test } from "node:test";
import { practiceQuestions } from "../src/data/practiceQuestions";
import { createWorkspace, loadWorkspace, practiceStorageKey, saveWorkspace, switchSession } from "../src/lib/storage/practiceWorkspace";
import { createFreeSession, createPracticeSession, defaultEvaluationInstructions, defaultOptions, formatReading, hasReading, questionsForOptions, spreads, type FreeReadingInput, type SpreadId } from "../src/lib/tarot/practice";

test("all 31 reviewed records are reused and the general pool covers the requested subjects", () => {
  assert.equal(practiceQuestions.filter((item) => item.id.includes("_consult_")).length, 19);
  assert.equal(practiceQuestions.filter((item) => item.focus).length, 12);
  const general = questionsForOptions(defaultOptions);
  assert.ok(general.every((item) => !item.focus));
  for (const category of ["love", "crush", "reunion", "new_connection", "career", "job_search", "job_change", "business", "money", "relationship", "self_exploration"]) {
    assert.ok(general.some((item) => item.category === category), category);
  }
  for (const difficulty of ["beginner", "intermediate", "advanced"]) {
    assert.ok(general.some((item) => item.difficulty === difficulty), difficulty);
  }
});

test("question pools stay independent from general draws and avoid recent questions", () => {
  const options = { ...defaultOptions, category: "career" } as const;
  const first = createPracticeSession(options, [], sequence(0.2, 0.1, 0.1));
  const otherDraw = createPracticeSession(options, [], sequence(0.2, 0.9, 0.9));
  assert.equal(first.question.id, otherDraw.question.id);
  assert.notEqual(first.cards[0].cardId, otherDraw.cards[0].cardId);
  assert.equal(first.cards[0].orientation, "upright");
  assert.equal(otherDraw.cards[0].orientation, "reversed");
  const next = createPracticeSession(options, [first.question.id], () => 0);
  assert.notEqual(next.question.id, first.question.id);
});

test("all spreads draw unique cards and automatic spreads fit the question", () => {
  for (const spread of Object.keys(spreads) as SpreadId[]) {
    const session = createPracticeSession({ ...defaultOptions, spread, directions: "upright" }, [], () => 0.8);
    assert.equal(session.cards.length, spreads[spread].positions.length);
    assert.equal(new Set(session.cards.map(({ cardId }) => cardId)).size, session.cards.length);
    assert.ok(session.cards.every(({ orientation }) => orientation === "upright"));
    assert.ok(questionsForOptions({ ...defaultOptions, spread }).some(({ id }) => id === session.question.id));
  }
  const session = createPracticeSession({ ...defaultOptions, spread: "any-three", category: "job_change" }, [], () => 0.1);
  assert.equal(session.question.kind, "choice");
  assert.ok(["choice", "obstacle"].includes(session.spread));
  assert.throws(() => createPracticeSession({ ...defaultOptions, category: "money", spread: "relationship" }), /조건/);
});

test("focused practice fixes the card and draws other spaces independently", () => {
  const session = createPracticeSession({
    ...defaultOptions, mode: "focused", spread: "any-three", directions: "upright",
    category: "general", focusCard: "major_00_fool", focusDirection: "random",
  }, [], () => 0);
  assert.equal(session.cards[0].cardId, "major_00_fool");
  assert.equal(session.cards[0].orientation, "reversed");
  assert.equal(session.question.focus?.orientation, "reversed");
  assert.ok(session.cards.slice(1).every(({ cardId, orientation }) => cardId !== "major_00_fool" && orientation === "upright"));
  const unmatched = createPracticeSession({
    ...defaultOptions, mode: "focused", category: "money", focusCard: "major_21_world", focusDirection: "reversed",
  });
  assert.ok(!unmatched.question.focus);
  assert.equal(unmatched.cards[0].cardId, "major_21_world");
});

test("manual cards preserve physical order and reject missing or repeated cards", () => {
  const options = { ...defaultOptions, mode: "free", spread: "timeline" } as const;
  const input: FreeReadingInput = {
    category: "career", background: "실제 상황", question: "직장에서 어떤 흐름이 이어질까요?",
    cards: [
      { cardId: "major_01_magician", orientation: "reversed" },
      { cardId: "major_02_high_priestess", orientation: "upright" },
      { cardId: "major_03_empress", orientation: "reversed" },
    ],
  };
  const manual = createFreeSession(options, input);
  assert.deepEqual(manual.cards.map(({ cardId, orientation }) => ({ cardId, orientation })), input.cards);
  assert.equal(manual.question.text, input.question);
  assert.throws(() => createFreeSession(options, { ...input, cards: input.cards.slice(1) }), /모든 위치/);
  assert.throws(() => createFreeSession(options, { ...input, cards: [input.cards[0], ...input.cards.slice(0, 2)] }), /두 번/);
  assert.throws(() => createFreeSession(options, { ...input, question: " " }), /질문/);
});

test("workspace restores cards and short drafts, and preserves written sessions across new sessions", () => {
  const entry = createPracticeSession(defaultOptions);
  const current = createWorkspace({
    ...entry, cards: [{ ...entry.cards[0], text: "한 줄" }], synthesis: "종합", integrated: true,
  });
  current.instructions = "내 기준으로 평가";
  const next = switchSession(current, createPracticeSession({ ...defaultOptions, spread: "any-three" }));
  assert.equal(next.saved[0].synthesis, "종합");
  assert.ok(hasReading(next.saved[0]));
  const ram = new Map<string, string>();
  const storage = { getItem: (key: string) => ram.get(key) ?? null, setItem: (key: string, value: string) => { ram.set(key, value); } };
  assert.ok(saveWorkspace(next, storage));
  const restored = loadWorkspace(storage);
  assert.deepEqual(restored, next);
  assert.deepEqual(switchSession(restored!, restored!.saved[0]).active, current.active);
  assert.equal(saveWorkspace(next, { ...storage, setItem: () => { throw new Error("Quota"); } }), false);
  storage.setItem(practiceStorageKey, '{"version":999}');
  assert.equal(loadWorkspace(storage), null);
});

test("both clipboard formats preserve position, orientation and actual reading text", () => {
  const session = createPracticeSession({ ...defaultOptions, spread: "timeline" }, [], () => 0.8);
  session.cards[0].text = "첫 줄\n다음 줄";
  session.synthesis = "전체 흐름";
  const plain = formatReading(session);
  assert.ok(plain.includes(session.question.text));
  assert.match(plain, /Rider–Waite–Smith/);
  assert.match(plain, /과거 · .+ \(역방향\)\n첫 줄\n다음 줄/);
  assert.match(plain, /종합 리딩\n전체 흐름/);
  assert.doesNotMatch(plain, /ChatGPT 평가 지침/);
  assert.equal(formatReading(session, "사용자 지침"), plain + "\n\nChatGPT 평가 지침\n사용자 지침");
  assert.ok(formatReading(session, " ").endsWith(defaultEvaluationInstructions));
});

function sequence(...values: number[]) {
  let index = 0;
  return () => values[index++] ?? 0;
}

test("both previously sparse spreads have at least five distinct general situations", () => {
  for (const spread of ["timeline", "relationship"] as const) {
    const pool = questionsForOptions({ ...defaultOptions, spread });
    assert.ok(pool.length >= 5, spread);
    assert.equal(new Set(pool.map(({ persona }) => persona.background)).size, pool.length);
    assert.ok(pool.every(({ focus }) => !focus));
  }
});

test("risk and prerequisite questions stay out of predictive spreads", () => {
  const ids = new Set(["reunion_consult_001", "reunion_consult_003", "business_consult_003", "money_consult_003"]);
  for (const spread of ["timeline", "relationship", "development"] as const) {
    assert.ok(questionsForOptions({ ...defaultOptions, spread }).every(({ id }) => !ids.has(id)));
  }
});

test("integrated export retains the cards and preserves user whitespace", () => {
  const session = createPracticeSession({ ...defaultOptions, spread: "obstacle" }, [], () => 0.4);
  session.synthesis = "  전체 흐름\n다음 줄  ";
  const output = formatReading(session, "  내 지침\n");
  assert.match(output, /카드 배치\n1\. 현재 상황 .+\n2\. 장애물 .+\n3\. 조언/);
  assert.doesNotMatch(output, /작성 없음/);
  assert.ok(output.includes("종합 리딩\n" + session.synthesis));
  assert.ok(output.endsWith("  내 지침\n"));
  session.cards[0].text = "  카드 메모\n";
  assert.ok(formatReading(session).includes("\n  카드 메모\n"));
});
