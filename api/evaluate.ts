import type { VercelRequest, VercelResponse } from "@vercel/node";
import { evaluateReading } from "../server/evaluate";
import { isAiProvider } from "../src/lib/ai/types";
import type { TarotQuestion } from "../src/types";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "POST 요청만 지원합니다." });
  }

  const problem = req.body?.problem as TarotQuestion | undefined;
  const answer = typeof req.body?.answer === "string" ? req.body.answer.trim() : "";
  const provider = req.body?.provider;

  logApiDebug("request", {
    card_id: problem?.card_id,
    orientation: problem?.orientation,
    category: problem?.category,
    position: problem?.position,
    answerLength: answer.length,
  });

  if (!problem || !answer) {
    return res.status(400).json({ ok: false, error: "문제와 답변을 모두 입력해 주세요." });
  }
  if (provider !== undefined && !isAiProvider(provider)) {
    return res.status(400).json({ ok: false, error: "Unsupported AI provider." });
  }

  try {
    const result = await evaluateReading(problem, answer, provider);
    return res.status(200).json({ ok: true, ...result, ...(process.env.NODE_ENV === "production" ? {} : { debugSource: "current-server" }) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "채점 중 알 수 없는 오류가 발생했습니다.";
    return res.status(500).json({ ok: false, error: message, ...(process.env.NODE_ENV === "production" ? {} : { debugSource: "current-server" }) });
  }
}

function logApiDebug(event: string, payload: Record<string, unknown>) {
  if (process.env.NODE_ENV === "production") return;

  console.debug(`[TarotTrainer API] ${event}`, payload);
}
