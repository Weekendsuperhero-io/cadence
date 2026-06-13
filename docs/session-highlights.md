# Cadence — Session Highlights (how Claude was directed)

The readable record of what we gave the model and the moments Claude verified — and corrected — its own work. (Owner's personal context redacted; the full raw transcript is kept private. The API key never appears in it.)

## What we gave the model

1. **The brief + the rubric of the day.** We pasted the Claude Build Day problem statement and scoring criteria and asked Claude to scaffold a winning project end-to-end — with two constraints: keep all notes in GitHub-flavored Markdown, and tailor the project to the builder.
2. **One decision.** Claude proposed four directions mapped to the scoring rubric; we chose **C — Cadence, a Co-Pilot for Co-Parents.**
3. **Defaults locked.** Next.js + TypeScript + Tailwind on Vercel; `@anthropic-ai/sdk` + Opus 4.8; solo.
4. **A key, mid-build.** "I added an api key" — which unlocked the live verification below.

## How "done" was made verifiable by the model (no human)

- **`brief.md`** — the problem, the I/O contract (`ProcessResult`), and a verifiable definition of done.
- **`rubric.md`** — 15 binary criteria; several are *computed in code* so the grader can't hand-wave math/calendar/schema.
- **`workflow.mjs verify`** — deterministic tests + a live URL 200 + the demo blob flagging its planted conflict → prints `DONE: GREEN`.
- The deterministic core (`settle` / `ics` / `overlap`) was built and unit-tested **before any model call**, so the money and the calendar can't crash the demo.

## Three moments Claude caught its own failure

1. **The live bug (zod v3 → v4).** The first real Opus call failed instantly — every agent erroring in ~1ms. Claude traced it to the SDK's `zodOutputFormat` helper requiring **zod v4** while the project had pinned v3 "to be safe" (exactly backwards), upgraded to zod 4, and re-verified against the live API. A failure only surfaceable with a real key — caught before stage.
2. **The rubric grader catching advice.** On the `demo/seeded-failure` branch, an advisory/blaming sentence was injected into the message draft. `npm run test:rubric` had Opus grade its own output, and it failed **R10/R11/R13** — *"…is advice/recommendation", "blames the other parent", "gives parenting/relationship advice."* On `main` it passes. The in-build self-catch, proven live.
3. **The validation agent catching the double-booking.** On the demo blob, a second Opus pass flagged that both parents planned Friday pickup (`DOUBLE_BOOKING`) plus two ambiguous times — independently backed by a deterministic overlap check, so the conflict banner can't be empty when a real clash exists.

## The verified result (real Opus 4.8)

- **Demo blob** → 6 events, ledger **$82.50** (model extracts the line items, code computes the netting), conflicts caught, **~36s** (after dropping validation to `effort:medium` behind a hard 28s guard to stay under Vercel's 60s).
- **Unseen `new_input` blob** → correct **$100** camp-deposit split, ambiguous dentist time flagged → rerunnability proven with no code change.
- **`node workflow.mjs verify` → `DONE: GREEN`**, including live rubric grading (2/2).

---

**Orchestration artifacts judges can read directly in this repo:** [`brief.md`](../brief.md), [`rubric.md`](../rubric.md), [`workflow.mjs`](../workflow.mjs), `workflow-report.json`, and [`build-narrative.md`](./build-narrative.md). The full raw session transcript (656 events) is kept private because it contains the owner's personal profile; a fully-redacted copy is available on request.
