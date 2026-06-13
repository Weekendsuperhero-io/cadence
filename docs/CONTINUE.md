# Cadence — Continue Here (handoff)

New session? Say: **"Continue Cadence — read docs/CONTINUE.md."** Everything is on disk + git.

## What it is
Next.js + TS + Tailwind v4 — "a Co-Pilot for Co-Parents." Paste messy co-parent messages → clean **schedule**, reconciled **settle-up**, neutral **message**, and **conflicts** to confirm. 4-agent **Opus 4.8** pipeline + deterministic settle/ics/overlap. Engine: `lib/orchestrator.ts` → `runPipeline`; offline goldens via `lib/fixtures.ts` → `matchGolden`.

## State — built + verified
- **Web app** — `npm test` 21 green · `npm run build` green · `npm run dev` → http://localhost:3000. Key in `.env.local` (`ANTHROPIC_API_KEY`, `NEXT_PUBLIC_SAFE_MODE=1`).
- **cadence-mcp** (`cadence-mcp/`) — stdio MCP server wrapping the engine. Tool **`untangle({ blob })`** → structured `ProcessResult` **+** inline `ui://cadence/result` widget (`text/html;profile=mcp-app`). `npm run mcp:smoke` = 13/13 offline; live path proven (~26s, correct settle-up, caught double-booking). Register:
  `claude mcp add cadence -- <repo>/node_modules/.bin/tsx --tsconfig <repo>/cadence-mcp/tsconfig.json <repo>/cadence-mcp/src/index.ts`
- **UI** — glass **crystal** surfaces + teal hover-glow across all components, plus **dark mode** via the 🌙 toggle (class-based `.dark`, no-flash script in `app/layout.tsx`, `components/ThemeToggle.tsx`). Glass/dark knobs live in `app/globals.css` (`--glass-surface*`, `:root.dark`). Glass aesthetic was *lifted* from the kit — no kit deps added.

## Blocked (needs Mark)
- **Real-data test** — EventKit / AgentMail / iMessage MCPs are **gateway resources, not callable tools** in this runtime (re-confirmed: ToolSearch, the `subagent` bridge, and `ReadMcpResourceTool` all fail). Fix: register them as **direct session MCP servers + restart** (e.g. `claude mcp add imessage -- npx -y imessage-mcp`; eventkit/agentmail as stdio binaries), then pull events + co-parent emails/iMessages → one blob → `untangle({ blob, live: true })`. Co-parents: Jessica Leon (Metztli), Rachel Blake (Sebastian & Shane) — be sensitive re: the Rachel separation.
- **Deploy** — GitHub repo push + Vercel need Mark's login.

## Housekeeping
- **`os-glass/`** is a separate nested git repo (the shadcn glass kit Mark added). It's **excluded from `tsconfig.json`** so it doesn't break typecheck/build. Consider gitignoring or removing it once done.
- **Uncommitted:** `cadence-mcp/`, the UI changes (`app/`, `components/`, `tsconfig.json`), `package.json`/`-lock`, this file. Nothing committed yet.

## Next
1. **cadence-mcp v2** — `untangle_window({ source, contact, days })` that pulls from the sibling MCPs itself + in-widget actions (Copy, `.ics`, add-to-calendar) via `app.callServerTool()`.
2. Commit the work; GitHub push + Vercel deploy.

Pointers: `cadence-mcp/README.md` · `README.md` · `brief.md` · `rubric.md` · `workflow.mjs`.
