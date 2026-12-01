import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { AiTokenUsage } from "../src/lib/ai/tokenUsage";
import { isAiProvider, type AiProvider } from "../src/lib/ai/types";

type Prompt = { system: string; user: string };
type Completion = { content: string; usage: AiTokenUsage };
type EvaluationProvider = { complete: (prompt: Prompt) => Promise<Completion> };

const MAX_OUTPUT_TOKENS = 4096;
const REQUEST_TIMEOUT_MS = 30_000;

export function createEvaluationProvider(requestedProvider?: AiProvider): EvaluationProvider {
  const provider = requestedProvider ?? process.env.AI_PROVIDER?.trim() ?? "gemini";
  if (!isAiProvider(provider)) throw new Error("AI_PROVIDER must be gemini, deepseek or openai.");

  const prefix = provider.toUpperCase();
  const apiKey = process.env[`${prefix}_API_KEY`]?.trim();
  if (!apiKey) throw new Error(`${prefix}_API_KEY is not configured.`);
  const model = process.env[`${prefix}_MODEL`]?.trim() || {
    gemini: "gemini-3.6-flash",
    deepseek: "deepseek-flash",
    openai: "",
  }[provider];
  if (!model) throw new Error(`${prefix}_MODEL is not configured.`);

  return {
    complete: async (prompt) => {
      try {
        return provider === "gemini"
          ? await completeWithGemini(apiKey, model, prompt)
          : await completeWithChat(provider, apiKey, model, prompt);
      } catch (error) {
        const status = error instanceof ProviderHttpError ? error.status : readStatus(error);
        throw new Error(`${provider} evaluation request failed${status ? ` (HTTP ${status})` : ""}.`);
      }
    },
  };
}

async function completeWithGemini(apiKey: string, model: string, prompt: Prompt): Promise<Completion> {
  const response = await new GoogleGenAI({ apiKey, httpOptions: { timeout: REQUEST_TIMEOUT_MS } }).models.generateContent({
    model,
    contents: prompt.user,
    config: {
      systemInstruction: prompt.system,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      responseMimeType: "application/json",
      ...(model.replace(/^models\//, "").startsWith("gemini-3") ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
    },
  });
  return {
    content: response.text ?? "",
    usage: {
      inputTokens: response.usageMetadata?.promptTokenCount ?? null,
      outputTokens: response.usageMetadata?.candidatesTokenCount ?? null,
      totalTokens: response.usageMetadata?.totalTokenCount ?? null,
      cachedInputTokens: response.usageMetadata?.cachedContentTokenCount ?? null,
      reasoningTokens: response.usageMetadata?.thoughtsTokenCount ?? null,
      provider: "Gemini",
      model: response.modelVersion ?? model,
    },
  };
}

async function completeWithChat(provider: "deepseek" | "openai", apiKey: string, model: string, prompt: Prompt): Promise<Completion> {
  const deepSeek = provider === "deepseek";
  const url = deepSeek ? "https://api.deepseek.com/chat/completions" : "https://api.openai.com/v1/chat/completions";
  const payload = {
    model,
    messages: [{ role: "system", content: prompt.system }, { role: "user", content: prompt.user }],
    ...(deepSeek ? { max_tokens: MAX_OUTPUT_TOKENS, temperature: 0.3 } : { max_completion_tokens: MAX_OUTPUT_TOKENS }),
    ...(deepSeek && model === "deepseek-flash" ? { thinking: { type: "disabled" } } : {}),
  };
  const send = (body: object) => fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  let response = await send({ ...payload, response_format: { type: "json_object" } });
  if (deepSeek && response.status === 400) response = await send(payload);
  if (!response.ok) throw new ProviderHttpError(response.status);
  const result = await response.json() as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
      prompt_cache_hit_tokens?: number;
      prompt_tokens_details?: { cached_tokens?: number };
      completion_tokens_details?: { reasoning_tokens?: number };
    };
  };
  return {
    content: result.choices?.[0]?.message?.content ?? "",
    usage: {
      inputTokens: result.usage?.prompt_tokens ?? null,
      outputTokens: result.usage?.completion_tokens ?? null,
      totalTokens: result.usage?.total_tokens ?? null,
      cachedInputTokens: result.usage?.prompt_tokens_details?.cached_tokens ?? result.usage?.prompt_cache_hit_tokens ?? null,
      reasoningTokens: result.usage?.completion_tokens_details?.reasoning_tokens ?? null,
      provider: deepSeek ? "DeepSeek" : "OpenAI",
      model: result.model ?? model,
    },
  };
}

class ProviderHttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

function readStatus(error: unknown) {
  return error && typeof error === "object" && "status" in error && typeof error.status === "number" ? error.status : undefined;
}
