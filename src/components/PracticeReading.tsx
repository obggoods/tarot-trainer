import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { TarotCardImage } from "./TarotCardImage";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { practiceCategories } from "../data/practiceQuestions";
import { getCardMeaning } from "../lib/tarot/getCard";
import { getCardMeta } from "../lib/tarot/getCardMeta";
import { orientationLabels, practiceModes, spreads, type ReadingCard, type ReadingSession } from "../lib/tarot/practice";

const suitAccent = { major: "bg-wine", wands: "bg-[#9d4b2f]", cups: "bg-[#33658a]", swords: "bg-night", pentacles: "bg-moss" };

export function PracticeReading({ session, onChange }: { session: ReadingSession; onChange: (session: ReadingSession) => void }) {
  const { question, spread, cards } = session;
  const { age, background, concern } = question.persona;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)]">
      <div className="sticky top-0 z-10 flex min-w-0 items-center gap-2 rounded-md border border-stone-200 bg-parchment px-3 py-2 lg:hidden">
        <h2 className="min-w-0 flex-1 text-sm font-semibold leading-5 text-night">{question.text}</h2>
        {age || background || concern ? <a className="shrink-0 text-xs font-semibold text-moss underline" href="#practice-persona">상황 보기</a> : null}
      </div>
      <Card className="p-5 lg:sticky lg:top-4">
        <section aria-label="현재 상담 문제">
          <div className="flex flex-wrap gap-x-2 gap-y-1 text-sm font-semibold text-stone-600">
            <span>{practiceCategories[question.category]}</span>
            <span aria-hidden="true">·</span>
            <span>{practiceModes[session.options.mode]}</span>
          </div>
          <h2 className="mt-2 hidden text-2xl font-semibold leading-snug text-stone-950 lg:block">{question.text}</h2>
          {age || background || concern ? (
            <div id="practice-persona" className="mt-4 scroll-mt-20 space-y-2 rounded-md border border-stone-200 bg-stone-50 p-3 text-sm leading-6 text-stone-700">
              <p className="font-semibold text-stone-950">내담자 상황{age ? ` · ${age}` : ""}</p>
              {background ? <p>{background}</p> : null}
              {concern ? <p>{concern}</p> : null}
            </div>
          ) : null}
          <p className="mt-4 text-sm text-stone-600">
            {spread === "one" ? "1카드" : `3카드 · ${spreads[spread].label}`}
          </p>
        </section>
      </Card>

      <section aria-label="리딩 작성" className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-lg font-semibold text-night">리딩 작성</h2>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-stone-700">
            <input type="checkbox" className="size-4 accent-night" checked={session.integrated}
              onChange={(event) => onChange({ ...session, integrated: event.target.checked })} />
            통합 리딩만 작성
          </label>
        </div>
        {cards.map((card, index) => (
          <CardReadingEditor key={`${index}-${card.cardId}`} card={card} index={index}
            position={spreads[spread].positions[index]} integrated={session.integrated} focus={question.focus}
            onChange={(text) => onChange({ ...session, cards: cards.map((item, i) => i === index ? { ...item, text } : item) })} />
        ))}
        <Card className="p-4 sm:p-5">
          <label htmlFor="practice-synthesis" className="font-semibold text-night">종합 리딩</label>
          <textarea id="practice-synthesis" value={session.synthesis}
            onChange={(event) => onChange({ ...session, synthesis: event.target.value })}
            placeholder={cards.length === 1 ? "질문에 답하는 리딩을 자유롭게 써보세요." : "카드 사이의 연결과 전체 흐름을 자유롭게 써보세요."}
            className="trainer-answer-textarea mt-2 block w-full resize-y rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-base leading-7 outline-none focus:ring-2 focus:ring-moss" />
        </Card>
      </section>
    </div>
  );
}

function CardReadingEditor({ card, index, position, integrated, focus, onChange }: {
  card: ReadingCard;
  index: number;
  position: string;
  integrated: boolean;
  focus: ReadingSession["question"]["focus"];
  onChange: (text: string) => void;
}) {
  const [showHint, setShowHint] = useState(false);
  const meta = getCardMeta(card.cardId)!;
  const accent = meta.arcana === "major" ? "major" : meta.suit ?? "wands";
  const meaning = showHint ? getCardMeaning(card.cardId, card.orientation) : undefined;
  const symbols = meaning && (meaning.symbolism?.length ? meaning.symbolism : getCardMeaning(card.cardId, "upright").symbolism);
  const contextualHint = showHint && focus?.cardId === card.cardId && focus.orientation === card.orientation ? focus.hints : undefined;
  const inputId = `practice-card-reading-${index}`;
  return (
    <Card className="min-w-0 p-3 sm:p-4">
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-4">
        <TarotCardImage cardId={card.cardId} alt={meta.name_ko} size="full" isReversed={card.orientation === "reversed"} />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-stone-600">{position}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-base font-semibold text-night">{meta.name_ko}</h3>
            <span className={`rounded px-1.5 py-0.5 text-xs font-semibold text-white ${suitAccent[accent]}`}>{orientationLabels[card.orientation]}</span>
          </div>
          {!integrated ? (
            <>
              <label className="sr-only" htmlFor={inputId}>{position} · {meta.name_ko} 해석</label>
              <textarea id={inputId} value={card.text} onChange={(event) => onChange(event.target.value)}
                placeholder="이 위치에서 카드가 뜻하는 내용을 써보세요."
                className="mt-2 block min-h-20 w-full resize-y rounded-md border border-stone-300 bg-stone-50 px-2.5 py-2 text-base leading-6 outline-none focus:ring-2 focus:ring-moss" />
            </>
          ) : null}
          <Button type="button" variant="ghost" className="mt-1 h-8 px-0" aria-expanded={showHint} aria-controls={`practice-hint-${index}`}
            onClick={() => setShowHint((visible) => !visible)}>
            <Lightbulb size={16} />{showHint ? "힌트 닫기" : "힌트 보기"}
          </Button>
        </div>
      </div>
      {meaning ? (
        <div id={`practice-hint-${index}`} className="mt-3 grid gap-2 rounded-md border border-stone-200 bg-stone-50 p-3 text-sm leading-6 text-stone-700">
          <p><strong>정통 의미</strong> {meaning.traditional_meaning || meaning.keywords.join(", ")}</p>
          {symbols?.length ? <div><strong>이미지와 상징</strong><ul className="list-disc pl-5">{symbols.map((symbol) => <li key={symbol}>{symbol}</li>)}</ul></div> : null}
          {contextualHint ? <p>{contextualHint.focus} {contextualHint.traditionalClue} {contextualHint.applicationGuide}</p> : null}
        </div>
      ) : null}
    </Card>
  );
}
