import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

/** Opus 4.8 — exact model id, no date suffix (confirmed via the claude-api skill). */
export const MODEL = "claude-opus-4-8";

let _client: Anthropic | null = null;

/** Lazy singleton. Reads ANTHROPIC_API_KEY from the environment. Server-side ONLY. */
export function anthropic(): Anthropic {
  if (!_client) {
    // maxRetries: 1 — the SDK already backs off on 429/5xx; cap extra retries to stay in budget.
    _client = new Anthropic({ maxRetries: 1 });
  }
  return _client;
}

export type Effort = "low" | "medium" | "high";

/**
 * Run one Opus 4.8 agent with a Zod-validated structured output.
 *
 * Uses messages.parse() + zodOutputFormat (the canonical structured-output path).
 * - thinking: adaptive (the only valid mode on 4.8)
 * - effort lives inside output_config alongside format
 * - NO temperature/top_p/top_k/budget_tokens (they 400 on 4.8)
 * - parsed_output is nullable (null on refusal/max_tokens) -> we guard and throw.
 */
export async function runStructured<T>(opts: {
  schema: z.ZodType<T>;
  system: string[];
  user: string;
  effort: Effort;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<T> {
  // CADENCE_AGENT_TIMEOUT_MS (set by long-running hosts like cadence-mcp) overrides the agent's
  // own timeout so larger real-world inputs aren't cut short. The web app leaves it unset (25s).
  const envTimeout = Number(process.env.CADENCE_AGENT_TIMEOUT_MS) || 0;
  const timeout = envTimeout || opts.timeoutMs;
  const client = timeout ? anthropic().withOptions({ timeout }) : anthropic();

  const res = await client.messages.parse({
    model: MODEL,
    max_tokens: opts.maxTokens ?? 8000,
    thinking: { type: "adaptive" },
    output_config: {
      effort: opts.effort,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      format: zodOutputFormat(opts.schema as any),
    },
    system: opts.system.map((text) => ({ type: "text" as const, text })),
    messages: [{ role: "user", content: opts.user }],
  });

  if (!res.parsed_output) {
    throw new Error(`Cadence: agent returned no parsed output (stop_reason=${res.stop_reason}).`);
  }
  return res.parsed_output as T;
}
