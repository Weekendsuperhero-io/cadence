# Cadence — Build Brief

> The brief is written imperatively so a model can act on it. It states the problem, the contract, and
> a verifiable definition of "done". To re-point the harness at a new problem, change this file +
> `rubric.md` + `fixtures/*_input.txt`, then run `node workflow.mjs all`.

## Problem

Separated co-parents exchange custody and money logistics as messy texts, emails, and notes. Critical
details — pickup times, who pays what, schedule changes — get lost or turn into conflict. There is no
neutral step that turns the mess into something you can act on and send.

## User

A separated parent who pastes a raw blob (texts, emails, notes) about an upcoming window of
co-parenting logistics. They want structure out, fast, with nothing to argue about.

## What it does (logistics only)

Given one text blob, produce four artifacts via a four-agent fan-out on `claude-opus-4-8`:

1. **SCHEDULE** — custody/handoff events `{title, child, start (ISO), end, parentResponsible, location,
   confidence, sourceLines}`, plus a downloadable `.ics`.
2. **SETTLE-UP** — shared expenses `{description, amount, paidBy, splitType, owedShares, sourceLines}`
   netted by **deterministic code** into a minimal "X owes Y $Z" ledger that reconciles to the cent.
3. **MESSAGE** — one neutral, ready-to-send BIFF message (brief, informative, friendly, firm). Facts
   only. Disputed items are deliberately omitted and asked about, never assumed.
4. **CONFLICTS** — a "things to confirm" list: schedule double-bookings, expense math mismatches,
   unsourced items, and ambiguous/unparseable dates. Found by a validation agent **and** an
   independent deterministic backstop, then merged.

Every extracted item carries `sourceLines` — the verbatim line(s) it came from.

## Out of scope (do NOT build)

Advice of any kind (legal, financial, mental-health, relationship). A dashboard as the product.
Retrieval/RAG. Personality analysis. Data storage. Auth.

## Interfaces (the contract agents must honor)

- Input: `{ blob: string }`
- Output: `ProcessResult` (see `lib/schemas.ts` — the single source of truth). Strict objects
  (`additionalProperties:false`); every event/expense/conflict has non-empty `sourceLines`.

## Constraints

`claude-opus-4-8` only; adaptive thinking; effort `medium` for the three extractors and `high` for the
validation pass + the rubric grader; no sampling params; server-side key; the shared safety clause
(logistics, never advice) enforced in every agent and as rubric criteria R10–R14.

## What "done" looks like (verifiable by the model, no human)

- `npm test` is green: deterministic schema/math/ics/overlap/golden assertions all pass.
- `npm run test:rubric` returns `overall_pass` for the demo and clean fixtures (Opus grades the output
  against `rubric.md`; criteria marked `computed:` defer to code).
- The deployed URL returns 200 and renders all four artifacts for the demo fixture; the conflict banner
  fires on the demo blob.
- The pipeline re-runs on a NEW blob (`fixtures/new_input.txt`) with no code change and still produces
  schema-valid output.

`node workflow.mjs verify` checks these and prints `DONE: GREEN` or `DONE: RED (reason)`.
