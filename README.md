# Cadence — a Co-Pilot for Co-Parents

**Paste the week's chaos. Get a clean schedule, a fair settle-up, and a neutral message you can actually send.** Chaos in → structure out.

> **Cadence organizes logistics. It is _not_ legal, financial, mental-health, or relationship advice.** It turns messages into a schedule, an expense ledger, and a neutral draft you review and send yourself. Always confirm details directly with the other parent. Cadence does not make decisions or store your data.

Built at **Claude Build Day** with Claude Code + **Opus 4.8** (`claude-opus-4-8`).

---

## The problem

Separated co-parents trade custody and money logistics as messy texts, emails, and notes. Pickup times, who-pays-what, and schedule changes get lost or turn into conflict. Cadence is the neutral step in between: paste the mess, get four structured artifacts.

| Artifact | What you get |
|---|---|
| **🗓 Schedule** | Week-at-a-glance custody/handoff events + a downloadable `.ics` |
| **💸 Settle-Up** | A minimal "X owes Y $Z" ledger, itemized, reconciled to the cent (computed in code, never by the model) |
| **✉️ Message** | One neutral, ready-to-send BIFF message — disputed items are left out and asked about, never assumed |
| **⚠️ Conflicts** | Double-bookings, math mismatches, and ambiguous dates — found by a validation agent **and** an independent deterministic backstop |

Every extracted item shows the **exact source line** it came from — nothing is invented.

---

## Quickstart

```bash
npm install
cp .env.local.example .env.local   # add your ANTHROPIC_API_KEY (server-side only)
npm run dev                        # http://localhost:3000
```

Click **"Load demo blob"** → **Untangle**. The demo runs offline from a committed snapshot (Safe Mode), so it works with or without a key. Anything *you* type runs live on Opus 4.8.

> **Note:** if your shell forces global npm installs, run installs as
> `env npm_config_global=false npm_config_location=project npm install`. Running scripts (`npm run dev/build/test`) is unaffected.

---

## "Done" is verifiable by the model — no human

```bash
npm test                 # deterministic: schema + ledger math + .ics + overlap + golden snapshots
npm run test:rubric      # Opus grades the output against rubric.md (needs ANTHROPIC_API_KEY)
node workflow.mjs verify # tests + a 200 from the live URL + the demo blob flags its planted conflict
#                        # -> prints "DONE: GREEN" or "DONE: RED (reason)"
```

**done = `npm test` green  AND  `test:rubric` overall_pass  AND  the deployed URL renders the demo fixture and flags the double-booking.**

Several rubric criteria (schema validity, calendar correctness, ledger reconciliation) are **computed in code**, and the Opus grader is told to defer to those verdicts — so a hallucinating grader can't pass genuinely broken math.

---

## Rerun it tomorrow on a new problem

The harness is generic. To point it at a different problem, change three inputs and re-run — **no code change**:

```
brief.md              # the problem + the contract + what "done" means
rubric.md             # binary, machine-gradable pass/fail criteria
fixtures/*_input.txt  # example inputs
```

```bash
node workflow.mjs all   # scaffold → generate → test → grade → verify → report
```

`fixtures/new_input.txt` is an unseen blob with **no snapshot** — run it live to prove the pipeline generalizes.

---

## How Claude verified its own work (the two self-catch beats)

1. **In-product** — the **validation agent** runs a second Opus pass whose only job is to find what the first passes got wrong. On the demo blob it catches a real contradiction (both parents planned Friday pickup) and the **Conflicts** banner fires. A deterministic overlap check independently flags the same thing, so the banner can't be empty when a real conflict exists.
2. **In-build** — `git checkout demo/seeded-failure` ships an output with an off-by-a-few-dollars ledger. `node workflow.mjs grade` prints the failing criterion → fix → re-grade passes. The model graded its own work against `rubric.md` and caught the regression.

---

## Architecture

```
POST /api/process { blob }                         (server-only; the browser never sees the key)
   │
   ├─ Stage A  PARALLEL   schedule agent ‖ expense agent          [Opus 4.8, effort: medium]
   ├─ Stage B  OUR CODE   settle() → ledger ; overlap() → flags   (deterministic, unit-tested)
   ├─ Stage C  PARALLEL   comms agent ‖ validation agent          [validation effort: high]
   └─ Stage D  assemble + merge model & deterministic conflicts → JSON
```

- **Opus 4.8 via `messages.parse()` + `zodOutputFormat`** — structured output validated against Zod (the single source of truth in `lib/schemas.ts`). Adaptive thinking; `effort` `medium`/`high`; no sampling params.
- **The ledger is computed by code, not the model** — the expense agent only emits line items; `lib/settle.ts` nets them, so the money is always correct on stage.
- **Safe Mode** — a pasted blob matching a golden returns a committed snapshot with zero API calls. Demo-proof and offline-safe; add `?live=1` to force the real pipeline.
- **Never a raw 500** — the route always returns a `{ ok, result?, error? }` envelope; per-agent failures degrade gracefully.

### Repo layout

```
app/            page.tsx (the one screen) + api/process + api/health
components/      InputPanel, ScheduleCard, SettleUpCard, MessageCard, ConflictBanner, SourceTrace, ui/
lib/            schemas.ts · settle.ts · ics.ts · overlap.ts (pure, tested)
                anthropic.ts · agents/* · prompts/* · orchestrator.ts · grader.ts · fixtures.ts
tests/          settle · ics · overlap · schemas · golden  (deterministic) + rubric.llm (graded)
brief.md  rubric.md  workflow.mjs        # the verifiable-done harness
```

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · `@anthropic-ai/sdk` + Opus 4.8 · Vitest · deployed on Vercel.

---

## Deploy (Vercel)

```bash
npx vercel                                  # preview
npx vercel env add ANTHROPIC_API_KEY production
npx vercel --prod                           # live URL
```

The key is read only inside `app/api/**` and is **never** prefixed `NEXT_PUBLIC_`. Confirm no real key string is committed before pushing.

---

## License

MIT. Built for Claude Build Day — see `docs/build-narrative.md` for how it was directed and where it caught itself.
