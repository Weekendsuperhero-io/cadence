/**
 * Offline, deterministic smoke test for cadence-mcp — proves the tool contract WITHOUT the
 * Claude host and WITHOUT any API calls.
 *
 * It spawns the real server over stdio in forced safe mode and runs the DEMO golden, which
 * `matchGolden` serves from a committed snapshot (so no ANTHROPIC_API_KEY is needed and nothing
 * hits the network). Asserts: `untangle` is listed; the structured result parses against the
 * REAL `ProcessResultSchema`; it came from the snapshot; and the `ui://cadence/result` widget is
 * present with the mcp-app MIME and the expected ledger / conflict content.
 *
 * Run: `npm run mcp:smoke`  (exit 0 = green, exit 1 = a check failed)
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { DEMO_INPUT } from "@/lib/fixtures";
import { ProcessResultSchema } from "@/lib/schemas";
import { RESULT_URI } from "../src/ui-resource";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const TSX = resolve(ROOT, "node_modules/.bin/tsx");
const TSCONFIG = resolve(ROOT, "cadence-mcp/tsconfig.json");
const ENTRY = resolve(ROOT, "cadence-mcp/src/index.ts");

let failures = 0;
function check(cond: unknown, msg: string): void {
  console.error(cond ? `ok    ${msg}` : `FAIL  ${msg}`);
  if (!cond) failures++;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyResult = {
  isError?: boolean;
  structuredContent?: any;
  content?: Array<{ type: string; text?: string; resource?: { uri?: string; mimeType?: string; text?: string } }>;
};

async function main(): Promise<void> {
  // Inherit the real environment (PATH etc. so tsx can spawn node) but FORCE safe mode on.
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (typeof v === "string") env[k] = v;
  env.NEXT_PUBLIC_SAFE_MODE = "1";

  const transport = new StdioClientTransport({
    command: TSX,
    args: ["--tsconfig", TSCONFIG, ENTRY],
    env,
    cwd: ROOT,
  });
  const client = new Client({ name: "cadence-smoke", version: "0.1.0" });
  await client.connect(transport);

  try {
    const { tools } = await client.listTools();
    check(tools.some((t) => t.name === "untangle"), "tools/list exposes `untangle`");

    const res = (await client.callTool({
      name: "untangle",
      arguments: { blob: DEMO_INPUT },
    })) as AnyResult;

    check(!res.isError, "untangle did not error on the demo blob");
    check(res.structuredContent?.ok === true, "structuredContent.ok === true");

    const parsed = ProcessResultSchema.safeParse(res.structuredContent?.result);
    check(parsed.success, "structuredContent.result parses against the real ProcessResultSchema");
    check(
      res.structuredContent?.result?.meta?.usedSafeMode === true,
      "result came from the offline snapshot (meta.usedSafeMode) — zero API calls",
    );
    check(
      res.structuredContent?.result?.ledger?.net?.[0]?.amount === 82.5,
      "ledger nets out to $82.50 (Dana → Parent A)",
    );

    const widget = (res.content ?? []).find(
      (c) => c.type === "resource" && c.resource?.uri === RESULT_URI,
    );
    check(!!widget, `content includes the ${RESULT_URI} widget`);
    const html = widget?.resource?.text ?? "";
    const mime = widget?.resource?.mimeType ?? "";
    check(html.length > 0, "widget HTML is non-empty");
    check(/text\/html/.test(mime), `widget mimeType is text/html (got "${mime}")`);
    check(mime.includes("profile=mcp-app"), "widget mimeType carries the mcp-app profile");
    check(html.includes("$82.50"), "widget HTML shows the $82.50 settle-up");
    check(
      html.includes("Both parents are planning Friday pickup"),
      "widget HTML shows the double-booking conflict",
    );

    const textBlock = (res.content ?? []).find((c) => c.type === "text");
    check(!!textBlock && /Settle-up/.test(textBlock.text ?? ""), "content includes a plain-text gist fallback");
  } finally {
    await client.close();
  }

  if (failures) {
    console.error(`\n${failures} check(s) FAILED`);
    process.exit(1);
  }
  console.error("\nAll smoke checks passed ✓  (offline, zero API calls)");
}

main().catch((e) => {
  console.error("smoke harness error:", e);
  process.exit(1);
});
