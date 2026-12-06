import "server-only";
import { httpError } from "../providers/http-error";
import type { LLMProvider, LLMResult, Message } from "./types";

/** Adapter for any OpenAI-compatible /chat/completions endpoint (Gemini, OpenRouter, Ollama…). */
export function openAICompatible(cfg: {
  name: string;
  baseUrl: string | undefined;
  apiKey: string | undefined;
  model: string | undefined;
  reasoningEffort?: string;
  price: LLMProvider["price"];
  headers?: Record<string, string>;
}): LLMProvider {
  const configured = !!(cfg.baseUrl && cfg.apiKey && cfg.model);
  return {
    name: cfg.name,
    model: cfg.model ?? "",
    configured,
    price: cfg.price,
    async generate(messages: Message[], { maxTokens, timeoutMs }): Promise<LLMResult> {
      const body: Record<string, unknown> = {
        model: cfg.model,
        max_tokens: maxTokens,
        temperature: 0,
        messages,
      };
      if (cfg.reasoningEffort) body.reasoning_effort = cfg.reasoningEffort;

      const res = await fetch(`${cfg.baseUrl!.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          "Content-Type": "application/json",
          ...cfg.headers,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw await httpError(res);
      const data = await res.json();
      return {
        text: data?.choices?.[0]?.message?.content ?? "",
        usage: data?.usage
          ? { inputTokens: data.usage.prompt_tokens ?? 0, outputTokens: data.usage.completion_tokens ?? 0 }
          : null,
        costUsd: reportedCost(data),
      };
    },
  };
}

/** Vercel AI Gateway puts the cost in provider_metadata.gateway.cost; OpenRouter in usage.cost. */
function reportedCost(data: unknown): number | null {
  const d = data as {
    usage?: { cost?: unknown };
    provider_metadata?: { gateway?: { cost?: unknown } };
    choices?: { message?: { provider_metadata?: { gateway?: { cost?: unknown } } } }[];
  };
  const raw = d?.choices?.[0]?.message?.provider_metadata?.gateway?.cost ?? d?.provider_metadata?.gateway?.cost ?? d?.usage?.cost;
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function price(inP: string | undefined, outP: string | undefined): LLMProvider["price"] {
  const i = Number(inP), o = Number(outP);
  return inP?.trim() && outP?.trim() && Number.isFinite(i) && Number.isFinite(o) ? { inPerM: i, outPerM: o } : null;
}
