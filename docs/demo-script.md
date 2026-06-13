# Cadence — Demo Scripts

## Pre-demo checklist (do this before you present)

- [ ] `npm run dev` (or open the Vercel prod URL) — have it loaded in a tab **before** you walk up.
- [ ] Safe Mode ON (default) so the demo blobs run instantly and offline. Keep a second tab ready for a judge to paste their own text (that runs live on Opus 4.8).
- [ ] If demoing live input, fire one warm-up run ~2 min before so the first structured-output call isn't cold.
- [ ] Terminal open in the repo for the `workflow.mjs` beat.
- [ ] `git status` clean; know that `git checkout demo/seeded-failure` is your in-build catch.

---

## 1-minute video (submission)

| Time | On screen | Say |
|---|---|---|
| 0:00–0:10 | Paste the demo blob, hit Untangle | "Co-parents drown in logistics texts. Cadence turns the chaos into structure." |
| 0:10–0:30 | Four artifacts render; hover a line to show the source trace | "A clean schedule, a settle-up that reconciles to the cent, and a neutral message to send. Every line traces back to the source — nothing invented." |
| 0:30–0:45 | The red **Conflicts** banner | "It caught that both parents planned Friday pickup — I never told it that. It read both messages and refused to guess. It left that out of the draft and asked instead." |
| 0:45–0:58 | Cut to terminal: `node workflow.mjs verify` → `DONE: GREEN` | "Done isn't a vibe — it's a green test suite, a rubric the model grades itself against, and a live URL. And it reruns on any new blob." |
| 0:58–1:00 | Disclaimer on screen | "Cadence does logistics, not advice." |

---

## 3-minute live (Round 2)

1. **(0:00–0:30) Problem + framing.** "I'm a solo dad co-parenting across two homes. Every week is a pile of texts. Cadence is a **logistics tool** — not advice — that turns it into a schedule, a settle-up, and a message to send."
2. **(0:30–1:15) Live run** on the demo blob. Show the four artifacts. Open a source trace; download the `.ics`; point at the **$82.50** settle-up — "this number is computed in code, not by the model, so it's always right."
3. **(1:15–1:50) In-product self-catch.** Point at the **Conflicts** banner. "The validation agent is a second Opus pass whose only job is to find what the first passes got wrong. It caught the Friday double-booking and the ambiguous handoff, and the message deliberately omits them."
4. **(1:50–2:35) In-build self-verification — the Orchestration story.** Terminal: `node workflow.mjs all`. Walk generate → deterministic tests → the rubric grade. Then `git checkout demo/seeded-failure && node workflow.mjs grade` → the grader prints a **FAIL** with evidence → fix → re-grade **PASS**. "The model graded its own work against `rubric.md` and caught the regression."
5. **(2:35–3:00) Rerunnable.** Hand it `fixtures/new_input.txt`, `node workflow.mjs verify` → GREEN. "Another team could rerun this tomorrow on a new problem — swap the brief, the rubric, and the input. Here's the live URL and the repo."

**Q&A prep:** be ready to open `rubric.md`, the route handler proving the key is server-side, and `workflow-report.json`.
