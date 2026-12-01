import { useState, type FormEvent } from "react";
import { RefreshCw } from "lucide-react";
import { practiceCategories, practiceQuestions, type PracticeCategory } from "../data/practiceQuestions";
import { deckCards, orientationLabels, practiceModes, spreads, type FreeReadingInput, type PracticeMode, type PracticeOptions, type ReadingSession } from "../lib/tarot/practice";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

const controlClass = "h-10 w-full min-w-0 rounded-md border border-stone-300 bg-white px-2.5 text-sm text-night outline-none focus:ring-2 focus:ring-moss";
const textareaClass = "w-full resize-y rounded-md border border-stone-300 bg-white px-2.5 py-2 text-base text-night outline-none focus:ring-2 focus:ring-moss";
const difficulties = { any: "전체 난이도", beginner: "입문", intermediate: "중급", advanced: "상급" };
const modes = Object.entries(practiceModes) as [PracticeMode, string][];
const emptyCard: FreeReadingInput["cards"][number] = { cardId: "", orientation: "upright" };

export function PracticeSetup({ options, current, error, onChange, onStart }: {
  options: PracticeOptions;
  current: ReadingSession;
  error: string;
  onChange: (options: PracticeOptions) => void;
  onStart: (input?: FreeReadingInput) => void;
}) {
  const free = options.mode === "free";
  const focused = options.mode === "focused";
  const [manualQuestion, setManualQuestion] = useState(current.options.mode === "free" ? current.question.text : "");
  const [manualContext, setManualContext] = useState(current.options.mode === "free" ? current.question.persona.background : "");
  const [manualCards, setManualCards] = useState<FreeReadingInput["cards"]>(() => current.options.mode === "free"
    ? current.cards.map(({ cardId, orientation }) => ({ cardId, orientation })) : []);

  const positions = spreads[options.spread === "any-three" ? "obstacle" : options.spread].positions;
  const categoryOptions = Object.entries(practiceCategories).filter(([id]) => free || practiceQuestions.some(
    (question) => question.category === id && (!question.focus || (focused && question.focus.cardId === options.focusCard
      && (options.focusDirection === "random" || question.focus.orientation === options.focusDirection))),
  ));

  function change<K extends keyof PracticeOptions>(name: K, value: PracticeOptions[K]) {
    onChange({ ...options, [name]: value });
  }

  function changeMode(mode: PracticeMode) {
    onChange({
      ...options,
      mode,
      category: mode === "free" ? (options.category === "any" ? "general" : options.category)
        : options.category !== "any" && !practiceQuestions.some(({ category, focus }) => category === options.category && !focus) ? "any" : options.category,
      spread: mode === "free" && options.spread === "any-three" ? "obstacle" : options.spread,
    });
  }

  function changeManualCard(index: number, patch: Partial<FreeReadingInput["cards"][number]>) {
    setManualCards((cards) => {
      const next = [...cards];
      next[index] = { ...(cards[index] ?? emptyCard), ...patch };
      return next;
    });
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onStart(free ? {
      category: options.category === "any" ? "general" : options.category as PracticeCategory,
      background: manualContext,
      question: manualQuestion,
      cards: positions.map((_, index) => manualCards[index] ?? emptyCard),
    } : undefined);
  }

  return (
    <Card className="p-4 sm:p-5">
      <h2 className="mb-2 text-base font-semibold text-night">연습 설정</h2>
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="연습 모드">
        {modes.map(([mode, label]) => (
          <Button key={mode} type="button" variant={mode === options.mode ? "primary" : "secondary"}
            aria-pressed={mode === options.mode} className="h-9 px-2.5 sm:px-3" onClick={() => changeMode(mode)}>
            {label}
          </Button>
        ))}
      </div>
      <form onSubmit={start} className="grid gap-3" aria-label="연습 설정">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-sm font-medium">상담 분야
            <select className={controlClass} value={options.category} onChange={(event) => change("category", event.target.value as PracticeOptions["category"])}>
              {!free ? <option value="any">무작위</option> : null}
              {options.category !== "any" && !categoryOptions.some(([id]) => id === options.category)
                ? <option value={options.category}>{practiceCategories[options.category]}</option> : null}
              {categoryOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {!free ? (
            <label className="grid gap-1 text-sm font-medium">난이도
              <select className={controlClass} value={options.difficulty} onChange={(event) => change("difficulty", event.target.value as PracticeOptions["difficulty"])}>
                {Object.entries(difficulties).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
          ) : null}
          <label className="grid gap-1 text-sm font-medium">스프레드
            <select className={controlClass} value={options.spread} onChange={(event) => change("spread", event.target.value as PracticeOptions["spread"])}>
              <option value="one">1카드</option>
              {!free ? <option value="any-three">3카드 · 질문에 맞춰 무작위</option> : null}
              {Object.entries(spreads).filter(([id]) => id !== "one").map(([id, spread]) => <option key={id} value={id}>3카드 · {spread.label}</option>)}
            </select>
          </label>
          {!free && (!focused || options.spread !== "one") ? (
            <label className="grid gap-1 text-sm font-medium">{focused ? "나머지 카드 방향" : "카드 방향"}
              <select className={controlClass} value={options.directions} onChange={(event) => change("directions", event.target.value as PracticeOptions["directions"])}>
                <option value="mixed">정·역방향 섞기</option>
                <option value="upright">정방향만</option>
              </select>
            </label>
          ) : null}
        </div>
        {focused ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-1 text-sm font-medium">집중 카드
              <CardSelect required value={options.focusCard} onChange={(value) => change("focusCard", value)} />
            </label>
            <label className="grid gap-1 text-sm font-medium">집중 카드 방향
              <DirectionSelect value={options.focusDirection} allowRandom onChange={(value) => change("focusDirection", value)} />
            </label>
          </div>
        ) : null}
        {free ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium">내담자 상황
                <textarea className={textareaClass} rows={2} value={manualContext} onChange={(event) => setManualContext(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm font-medium">상담 질문
                <textarea required className={textareaClass} rows={2} value={manualQuestion} onChange={(event) => setManualQuestion(event.target.value)} />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {positions.map((position, index) => {
                const card = manualCards[index] ?? emptyCard;
                const otherCards = positions.flatMap((_, i) => i !== index && manualCards[i]?.cardId ? [manualCards[i].cardId] : []);
                return (
                  <fieldset key={index} className="grid min-w-0 grid-cols-[minmax(0,1fr)_6rem] gap-2 rounded-md border border-stone-200 p-2">
                    <legend className="px-1 text-sm font-semibold text-night">{position}</legend>
                    <label className="min-w-0"><span className="sr-only">{position} 카드</span>
                      <CardSelect required value={card.cardId} unavailable={otherCards} onChange={(value) => changeManualCard(index, { cardId: value })} />
                    </label>
                    <label><span className="sr-only">{position} 방향</span>
                      <DirectionSelect value={card.orientation} onChange={(value) => {
                        if (value !== "random") changeManualCard(index, { orientation: value });
                      }} />
                    </label>
                  </fieldset>
                );
              })}
            </div>
          </>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit"><RefreshCw size={16} />{free ? "자유 리딩 시작" : "새 문제 생성"}</Button>
          {error ? <p role="alert" className="text-sm text-wine">{error}</p> : null}
        </div>
      </form>
    </Card>
  );
}

function CardSelect({ value, onChange, required, unavailable = [] }: {
  value: string; onChange: (value: string) => void; required: boolean; unavailable?: string[];
}) {
  return (
    <select className={controlClass} required={required} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">카드 선택</option>
      {deckCards.map(({ card_id, name_ko }) => <option key={card_id} value={card_id} disabled={unavailable.includes(card_id)}>{name_ko}</option>)}
    </select>
  );
}

function DirectionSelect({ value, onChange, allowRandom = false }: {
  value: PracticeOptions["focusDirection"]; onChange: (value: PracticeOptions["focusDirection"]) => void; allowRandom?: boolean;
}) {
  return (
    <select className={controlClass} value={value} onChange={(event) => onChange(event.target.value as PracticeOptions["focusDirection"])}>
      {allowRandom ? <option value="random">무작위</option> : null}
      {Object.entries(orientationLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select>
  );
}
