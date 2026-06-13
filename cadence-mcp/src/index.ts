/**
 * cadence-mcp — a stdio MCP server that wraps the Cadence engine and renders the four result
 * cards inline in the host (Claude), as a sibling to the EventKit / AgentMail / iMessage MCPs.
 *
 * One tool: `untangle({ blob })`. The handler is deliberately a faithful mirror of the web
 * app's `app/api/process/route.ts` — safe-mode `matchGolden` first (zero API calls), else the
 * live Opus 4.8 `runPipeline`, always returning a graceful envelope and never throwing.
 *
 * The result carries THREE things: the inline `ui://cadence/result` widget (resource), a
 * plain-text gist (for hosts that don't render widgets), and `structuredContent` (the full
 * ProcessResult, for programmatic / future use).
 *
 * stdio hygiene: stdout is the JSON-RPC channel — we log ONLY to stderr.
 */
import "./env"; // MUST be first: loads .env.local before the engine is imported.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { runPipeline } from "@/lib/orchestrator";
import { matchGolden } from "@/lib/fixtures";
import type { ProcessResult } from "@/lib/schemas";

import { renderResultHtml, shortPlainSummary } from "./render";
import { buildWidget } from "./ui-resource";

const MAX_BLOB = 12_000;

/** Build the success tool result: inline widget + text gist + structured ProcessResult. */
function successResult(result: ProcessResult) {
  return {
    content: [
      buildWidget(renderResultHtml(result)),
      { type: "text" as const, text: shortPlainSummary(result) },
    ],
    structuredContent: { ok: true, result },
  };
}

/** Build a graceful error result — a message the host can show, never a transport crash. */
function errorResult(message: string) {
  return {
    content: [{ type: "text" as const, text: message }],
    structuredContent: { ok: false, error: message },
    isError: true,
  };
}

/** The untangle handler — mirrors app/api/process/route.ts logic exactly. */
async function untangle({ blob, live }: { blob: string; live?: boolean }) {
  let text = (blob ?? "").trim();
  if (!text) return errorResult("Paste some messages first.");
  if (text.length > MAX_BLOB) text = text.slice(0, MAX_BLOB);

  const forceLive = live === true;
  const safeMode = process.env.NEXT_PUBLIC_SAFE_MODE !== "0";

  try {
    let result: ProcessResult | null = null;

    if (safeMode && !forceLive) {
      result = matchGolden(text); // committed snapshot, zero API calls
    }

    if (!result) {
      if (!process.env.ANTHROPIC_API_KEY) {
        return errorResult(
          "No ANTHROPIC_API_KEY configured for cadence-mcp. The built-in demo blob still works offline.",
        );
      }
      const referenceDate = new Date().toISOString().slice(0, 10);
      result = await runPipeline(text, referenceDate);
    }

    return successResult(result);
  } catch (e) {
    return errorResult(`Cadence hit an error: ${(e as Error).message}`);
  }
}

async function main() {
  const server = new McpServer({ name: "cadence", version: "0.1.0" });

  server.registerTool(
    "untangle",
    {
      title: "Untangle co-parent logistics",
      description:
        "Turn a messy co-parenting logistics blob (pasted texts, emails, notes) into a clean schedule, " +
        "a reconciled settle-up (who owes whom), a neutral ready-to-send message, and a list of conflicts " +
        "to confirm. Renders an inline Cadence widget. Built-in demo text runs offline; anything else needs " +
        "an Anthropic API key and runs the live Opus 4.8 pipeline.",
      inputSchema: {
        blob: z
          .string()
          .describe("The raw co-parenting logistics text to untangle — pasted messages, emails, or notes."),
        live: z
          .boolean()
          .optional()
          .describe(
            "Force the live Opus 4.8 pipeline even if the text matches a built-in demo (default false → demo text uses the offline snapshot).",
          ),
      },
      annotations: { title: "Untangle co-parent logistics", readOnlyHint: true, openWorldHint: true },
    },
    untangle,
  );

  await server.connect(new StdioServerTransport());
  // Print the effective agent timeout so a restart can be verified to have loaded the fix.
  const t = process.env.CADENCE_AGENT_TIMEOUT_MS ?? "25000 (per-agent default)";
  console.error(`[cadence-mcp] untangle ready on stdio · agent timeout ${t}ms`);
}

main().catch((e) => {
  console.error("[cadence-mcp] fatal:", e);
  process.exit(1);
});
