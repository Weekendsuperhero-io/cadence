# cadence-mcp

An MCP server that wraps the Cadence engine and renders the four result cards **inline in the host** (Claude), as a sibling to the EventKit / AgentMail / iMessage MCPs.

One tool — **`untangle({ blob })`** — takes a messy co-parenting logistics blob and returns a clean schedule, a reconciled settle-up, a neutral ready-to-send message, and the conflicts to confirm. It reuses the existing engine (`lib/orchestrator.ts` → `runPipeline`, `lib/fixtures.ts` → `matchGolden`) with **zero edits to `lib/`**.

## How it works

- **stdio MCP server** (`src/index.ts`) built on `@modelcontextprotocol/sdk`, run with `tsx` so it imports the engine directly via the `@/*` path alias — no build step, no bundler.
- The tool handler is a faithful mirror of the web app's `app/api/process/route.ts`: trim → cap 12k chars → **safe mode** (`matchGolden`, zero API calls) → else live **Opus 4.8** `runPipeline`. It never throws; errors come back as a graceful envelope.
- Each call returns three things:
  1. the inline **`ui://cadence/result`** widget — a self-contained `text/html;profile=mcp-app` document (the four cards, data baked in), built by `src/render.ts` + `src/ui-resource.ts`;
  2. a **plain-text gist** (fallback for hosts that don't render widgets);
  3. **`structuredContent`** `{ ok, result }` — the full `ProcessResult` for programmatic use.

## Prerequisites

- Deps are installed at the **repo root** (`npm install` already added `@modelcontextprotocol/sdk`, `@mcp-ui/server`, `tsx`, `dotenv`). The server shares the root `node_modules` on purpose — there must be exactly **one** `zod@4` (the SDK's `helpers/zod` requires `zod/v4`).
- `.env.local` at the repo root holds `ANTHROPIC_API_KEY` (for live runs) and `NEXT_PUBLIC_SAFE_MODE=1`. The server loads it itself via `src/env.ts` — you do **not** need it in your shell.

## Verify

```bash
# Offline, deterministic — spawns the server, runs the demo golden via the snapshot (zero API calls),
# and asserts the structured result + the ui://cadence/result widget. Exit 0 = green.
npm run mcp:smoke

# Visual — open the MCP Inspector and call `untangle` to see the widget render.
npm run mcp:inspect
```

## Register with Claude

```bash
claude mcp add cadence -- \
  /Users/weekendsuperhero/CODE/cadence/node_modules/.bin/tsx \
  --tsconfig /Users/weekendsuperhero/CODE/cadence/cadence-mcp/tsconfig.json \
  /Users/weekendsuperhero/CODE/cadence/cadence-mcp/src/index.ts
```

Absolute paths matter (the host launches the command from its own cwd). The direct `node_modules/.bin/tsx` binary is used instead of `npx tsx` because `npx` proved flaky in this environment. After adding, restart Claude, then call `untangle`:

- **Offline check:** paste the demo-week blob (`DEMO_INPUT` in `lib/fixtures.ts`) → renders from the snapshot, no API call.
- **Live check:** paste any fresh blob → runs the live Opus 4.8 pipeline (needs `ANTHROPIC_API_KEY`).

## Design notes / decision log

- **Widget delivery (the one open risk) is isolated in `src/ui-resource.ts`.** v1 uses `@mcp-ui/server` `createUIResource` with the **MCP Apps adapter** (`adapters: { mcpApps: { enabled: true } }`), which emits `text/html;profile=mcp-app` — the exact MIME this host renders (confirmed live: GitHub's `get_me`, the Weather chart). The HTML is baked into `resource.text`; no JS of ours, no external fetch. If a host ignored this, the fallbacks (plain `text/html` rawHtml, or a registered `ui://` template via `@modelcontextprotocol/ext-apps`, already present transitively) are a one-file change here.
- **No strict `outputSchema`.** The web route returns `runPipeline`'s output without validating it against `ProcessResultSchema`; declaring a strict MCP output schema could reject a live result the web app renders fine. `structuredContent` is still returned and passes through to clients.
- **stdio hygiene.** stdout carries protocol bytes only. `src/env.ts` loads dotenv with `quiet: true` (its tip uses `console.log` → stdout, which would corrupt JSON-RPC); all our logging goes to **stderr**.
- **Browser-only bits dropped from the v1 widget** (`.ics` download, clipboard Copy — they use `URL.createObjectURL` / `navigator.clipboard`). They return in v2 as in-widget actions.

## Scope

- **v1 (this):** `untangle({ blob, live? })` + inline widget.
- **v2 (future):** `untangle_window({ source, contact, days })` that pulls from the sibling EventKit / AgentMail / iMessage MCPs and normalizes to a blob; in-widget actions (Copy, add-to-calendar) via `app.callServerTool()`.

## Files

| File | Role |
|------|------|
| `src/index.ts` | MCP server + the `untangle` tool (mirrors the web route). |
| `src/render.ts` | `renderResultHtml` / `shortPlainSummary` — the four cards as self-contained HTML. |
| `src/ui-resource.ts` | `buildWidget` — the widget-delivery seam (`ui://cadence/result`). |
| `src/env.ts` | Loads the repo-root `.env.local` (quiet) before the engine imports. |
| `scripts/smoke.ts` | Offline, deterministic contract test (`npm run mcp:smoke`). |
| `tsconfig.json` | Extends root; `paths` map `@/*` → repo root so `tsx` resolves the engine. |
