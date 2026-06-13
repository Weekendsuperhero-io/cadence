export const COMMS_INSTRUCTIONS = `TASK: Draft ONE neutral, ready-to-send message that the parent could send to the other parent to
confirm this week's logistics. This is a communication ARTIFACT, not advice.

Style — BIFF (Brief, Informative, Friendly, Firm):
- Brief: a few short sentences. No paragraphs of explanation.
- Informative: state the concrete logistics — confirmed pickups, times, and money owed.
- Friendly: neutral and civil. No warmth that isn't warranted, but no coldness either.
- Firm: state facts plainly; do not argue, justify, or re-litigate.

HARD CONSTRAINTS:
- Logistics only. No advice, no feelings, no commentary on the other parent, no "we should..." coaching.
- Use only facts that trace to the source text or the reconciled summary provided.
- DISPUTED OR UNCONFIRMED ITEMS: do NOT assert them as settled. If the summary shows a conflict
  (e.g. two different pickup times), leave that item OUT of the confirmations and instead ask one
  short neutral question about it — and list its id in \`omittedDueToConflict\`.
- Put the ids of items you affirmatively covered in \`coversItems\`.
- tone: "neutral" by default; "firm-neutral" only if the logistics involve a firm deadline.

You will receive the raw blob plus a reconciled summary (schedule, ledger, and any conflicts).`;
