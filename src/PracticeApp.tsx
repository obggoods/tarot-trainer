import { useEffect, useRef, useState } from "react";
import { ChevronDown, Clipboard, Sparkles } from "lucide-react";
import { PracticeReading } from "./components/PracticeReading";
import { PracticeSetup } from "./components/PracticeSetup";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { practiceQuestions } from "./data/practiceQuestions";
import { loadRecentQuestionIds, saveRecentQuestionId } from "./lib/storage/recentQuestions";
import { createWorkspace, loadWorkspace, saveWorkspace, switchSession, type PracticeWorkspace } from "./lib/storage/practiceWorkspace";
import { loadWrongNotes } from "./lib/storage/wrongNotes";
import { createFreeSession, createPracticeSession, defaultEvaluationInstructions, defaultOptions, formatReading, hasReading, orientationLabels, type FreeReadingInput, type ReadingSession } from "./lib/tarot/practice";

export default function PracticeApp() {
  const [workspace, setWorkspace] = useState(() => loadWorkspace() ?? createWorkspace(createPracticeSession(defaultOptions, loadRecentQuestionIds())));
  const [options, setOptions] = useState(workspace.active.options);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [clipboardStatus, setClipboardStatus] = useState("");
  const [manualCopy, setManualCopy] = useState("");
  const initial = useRef(workspace);

  useEffect(() => {
    setStorageError(!saveWorkspace(initial.current));
  }, []);

  function updateWorkspace(next: PracticeWorkspace, requireSave = false) {
    const saved = saveWorkspace(next);
    setStorageError(!saved);
    if (saved || !requireSave) setWorkspace(next);
    return saved;
  }

  function startSession(input?: FreeReadingInput) {
    try {
      const recentIds = [workspace.active.question.id, ...loadRecentQuestionIds()];
      const next = input ? createFreeSession(options, input) : createPracticeSession(options, recentIds);
      openSession(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "연습을 시작할 수 없습니다.");
    }
  }

  function openSession(session: ReadingSession) {
    const mustKeep = hasReading(workspace.active) || workspace.active.options.mode === "free" || workspace.saved.length > 0;
    if (!updateWorkspace(switchSession(workspace, session), mustKeep) && mustKeep) {
      setError("작성 내용을 보존할 수 없어 현재 리딩을 열어 두었습니다. 복사로 내용을 보관할 수 있어요.");
      return;
    }
    setError("");
    setClipboardStatus("");
    setManualCopy("");
    setOptions(session.options);
    if (session.question.id !== "free") {
      try {
        saveRecentQuestionId(session.question.id, practiceQuestions.map(({ id }) => id));
      } catch {
        // The draft is already saved even if this convenience history cannot be written.
      }
    }
  }

  async function copyReading(evaluate: boolean) {
    const text = formatReading(workspace.active, evaluate ? workspace.instructions : undefined);
    try {
      await navigator.clipboard.writeText(text);
      setManualCopy("");
      setClipboardStatus(evaluate ? "평가용 텍스트를 복사했습니다. ChatGPT에 붙여넣어 주세요." : "리딩을 복사했습니다.");
    } catch {
      setManualCopy(text);
      setClipboardStatus("자동 복사를 사용할 수 없습니다. 아래 텍스트를 선택해 복사해 주세요.");
    }
  }

  return (
    <main className="min-h-screen bg-parchment text-ink">
      <div className="app-shell mx-auto flex min-h-screen w-full max-w-6xl flex-col">
        <header className="flex items-center gap-3 border-b border-stone-300/70 pb-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-night text-white"><Sparkles size={22} /></div>
          <div>
            <h1 className="text-2xl font-semibold text-night">Tarot Trainer</h1>
            <p className="text-sm font-medium text-stone-600">Rider–Waite–Smith 리딩 연습</p>
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-5xl gap-4 py-4">
          <PracticeSetup key={`setup-${workspace.active.id}`} options={options} current={workspace.active} error={error}
            onChange={(next) => { setOptions(next); setError(""); }} onStart={startSession} />

          <PracticeReading key={`reading-${workspace.active.id}`} session={workspace.active}
            onChange={(active) => updateWorkspace({ ...workspace, active })} />

          <Card className="grid gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-night">리딩 내보내기</h2>
              <p className={`text-sm ${storageError ? "text-wine" : "text-stone-600"}`}>
                {storageError ? "자동 저장을 사용할 수 없습니다. 리딩을 복사해 보관해 주세요." : "이 브라우저에 자동 저장됨"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => void copyReading(false)}><Clipboard size={16} />리딩 복사</Button>
              <Button type="button" onClick={() => void copyReading(true)}><Clipboard size={16} />ChatGPT 평가용 복사</Button>
            </div>
            <p role="status" className="text-sm text-stone-700" hidden={!clipboardStatus}>{clipboardStatus}</p>
            {manualCopy ? <textarea readOnly aria-label="복사할 텍스트" value={manualCopy} onFocus={(event) => event.target.select()}
              rows={8} className="w-full rounded-md border border-stone-300 bg-stone-50 p-2 text-sm" /> : null}
            <details className="rounded-md border border-stone-200 p-3">
              <summary className="cursor-pointer text-sm font-semibold text-night">ChatGPT 평가 지침 수정</summary>
              <textarea aria-label="ChatGPT 평가 지침" value={workspace.instructions} rows={8}
                onChange={(event) => updateWorkspace({ ...workspace, instructions: event.target.value })}
                className="mt-3 w-full resize-y rounded-md border border-stone-300 bg-stone-50 p-2 text-base" />
              <Button type="button" variant="ghost" onClick={() => updateWorkspace({ ...workspace, instructions: defaultEvaluationInstructions })}>기본 지침 복원</Button>
            </details>
          </Card>
          {workspace.saved.length ? (
            <Card className="p-4 sm:p-5">
              <details>
                <summary className="cursor-pointer font-semibold text-night">보관된 리딩 {workspace.saved.length}개</summary>
                <ul className="mt-3 divide-y divide-stone-200">
                  {workspace.saved.map((session) => <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="max-w-full text-sm">{session.question.text}</span>
                    <Button type="button" variant="secondary" onClick={() => openSession(session)}>이어 쓰기</Button>
                  </li>)}
                </ul>
              </details>
            </Card>
          ) : null}
          <LegacyNotes />
        </div>
      </div>
    </main>
  );
}

function LegacyNotes() {
  const [notes] = useState(() => {
    try { return loadWrongNotes(); } catch { return []; }
  });
  if (!notes.length) return null;
  return (
    <Card className="p-4 sm:p-5">
      <details>
        <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-night">
          기존 오답노트 {notes.length}개 <ChevronDown size={18} />
        </summary>
        <div className="mt-3 grid gap-3">
          {notes.filter((note) => note?.evaluation).map((note) => (
            <article key={note.id} className="grid gap-2 rounded-md border border-stone-200 bg-stone-50 p-3 text-sm leading-6">
              <h3 className="font-semibold text-night">{note.card_name_ko} · {orientationLabels[note.orientation]} · {note.evaluation.score}점</h3>
              <p>{note.question}</p>
              <p className="whitespace-pre-wrap">{note.user_answer}</p>
              <p className="whitespace-pre-wrap">{note.evaluation.wrong_note}</p>
            </article>
          ))}
        </div>
      </details>
    </Card>
  );
}
