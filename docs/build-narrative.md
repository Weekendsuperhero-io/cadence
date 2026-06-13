# How Cadence was built (and how it caught itself)

This is the human-readable companion to the Claude Code session log.

## The loop

Cadence was built with the loop the hackathon rewards: **brief → rubric → dynamic workflow → model-verifiable "done" → live URL.**

1. **`brief.md`** stated the problem, the I/O contract (`ProcessResult`), and a verifiable definition of "done".
2. **`rubric.md`** turned "good" into 15 binary, machine-gradable criteria — several of them *computed in code* so the grader can't hand-wave broken math.
3. **`workflow.mjs`** is the rerunnable harness: `scaffold → generate → test → grade → verify`. It reads `brief.md` + `rubric.md` + `fixtures/*_input.txt` as inputs, so the same script retargets to a new problem by swapping those files.
4. The deterministic core (`settle.ts`, `ics.ts`, `overlap.ts`) was built and unit-tested **before any model call**, so the money and the calendar can never crash the demo.

## Where the model verified its own work

- **In-product:** the **validation agent** runs a second Opus 4.8 pass to cross-check the first three. On the demo blob it catches a real contradiction — both parents planned Friday pickup — and the Conflicts banner fires. A deterministic overlap check independently flags the same pair, so the result is trustworthy even if one side misses.
- **In-build:** the `demo/seeded-failure` branch ships an output with a deliberately wrong ledger. `node workflow.mjs grade` has Opus score it against `rubric.md`; it returns a failing criterion with evidence. Fix, re-grade, green. The model caught the regression — no human eyeballing.

## Directing Opus 4.8

- `messages.parse()` + `zodOutputFormat` for structured output, validated against the Zod schemas in `lib/schemas.ts` (one source of truth for the model, the UI, and the tests).
- Adaptive thinking; `effort: "medium"` for the three extractors, `effort: "high"` for the correctness-sensitive validation pass and the rubric grader.
- A shared safety clause keeps every agent in the logistics lane; the same constraints are enforced as rubric criteria R10–R14.

## The session log

The full Claude Code transcript for this build lives under `~/.claude/` (the session JSONL). It contains no secrets — the `ANTHROPIC_API_KEY` is only ever read from the environment at runtime, never written into code or transcript. No key string is committed to the repo.

## How it maps to scoring

- **Impact** — co-parenting coordination is a real, widespread pain; Cadence reduces conflict and mental load.
- **Demo** — a clean chaos→structure transform plus two pre-tested self-catch beats.
- **Opus 4.8** — multi-agent fan-out over genuinely conflicting input, and a second pass that finds its own mistakes.
- **Orchestration** — `brief.md` + `rubric.md` + `workflow.mjs` make "done" model-verifiable and rerunnable on a new problem.
