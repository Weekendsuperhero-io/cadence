# Cadence — Continue Here (session handoff)

Drop this into a fresh session: **"Continue Cadence — read docs/CONTINUE.md."** Nothing is lost on restart; everything below is on disk + git.

## State (all built + verified)
- **Cadence web app** at `~/CODE/cadence` — Next.js + TS + Tailwind, 4-agent **Opus 4.8** pipeline, deterministic settle/ics/overlap, safe-mode golden fixtures. `npm test` = 21 green; `npm run test:rubric` = live grader 2/2; `node workflow.mjs verify` = **DONE: GREEN**. Live pipeline verified on real Opus (demo ~36s, conflicts caught, $82.50 ledger).
- Git: `main` clean + `demo/seeded-failure` branch. No secrets / no node_modules tracked. `package-lock.json` committed.
- **Pending (needs Mark's login):** public GitHub repo push + Vercel deploy (commands in the Obsidian "Cadence — Build Day Command Center.md").
- Run locally: `cd ~/CODE/cadence && npm run dev` → http://localhost:3000.
- Key is in `.env.local` (real `sk-ant`, never committed).

## Why we restarted: MCP reachability
The EventKit / AgentMail / (new) iMessage MCPs showed up as gateway **resources** (`ListMcpResourcesTool`) but were **not callable tools** in the agent runtime — `eventkit__*` / `agentmail__*` resolve nothing via ToolSearch; a subagent confirmed "No such tool available." They live behind a **gateway aggregator** (which only exposes `spawn_subagent`), and that bridge isn't loadable here either.

**Fix:** register the MCPs as **direct session MCP servers** (not only behind the gateway), then restart, e.g.:
```bash
claude mcp add imessage -- npx -y imessage-mcp            # the read-only one Mark installed
# agentmail / eventkit: add their built Rust binaries as stdio servers, or ensure they're in this session's .mcp.json (not just the gateway)
```
After restart, verify by calling `eventkit__list_events` / `agentmail__search_messages` directly. If they resolve as `mcp__*` tools, the real-data test is unblocked.

## Next two moves
1. **Real-data test** (once MCPs callable): pull events (`eventkit__list_events`, window) + co-parent emails (`agentmail__search_messages`, sender+date) → normalize to a blob → `POST localhost:3000/api/process?live=1` → eyeball the extracted schedule / settle-up / conflicts.
2. **`cadence-mcp` (MCP-UI v1)** — the strategic direction: wrap the existing `lib/` engine (`runPipeline`) in a TypeScript MCP server using `@mcp-ui/server`. Tool `untangle({ blob })` → returns structured result **+** a `ui://cadence/result` HTML widget (port the 4 cards) so it renders **inline in Claude**, next to the email/events/iMessage MCPs. Then the host can feed those siblings in → dissolves the ingestion problem and "stays in the app." v2: `untangle_window({source, contact, days})` + in-widget actions via `app.callServerTool()`. (TS, reusing the engine — intentionally not Rust; don't reimplement the pipeline.)

## Pointers
- Repo: `~/CODE/cadence` (README, brief.md, rubric.md, workflow.mjs, docs/).
- Command center + submission checklist: Obsidian `Cadence — Build Day Command Center.md`.
- iMessage decision: official `imessage@claude-plugins-official` (verified decodes attributedBody, read-only DB) or read-only `anipotts/imessage-mcp`.
