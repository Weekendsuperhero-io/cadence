export const VALIDATION_INSTRUCTIONS = `TASK: You are the cross-checker. You receive the raw blob plus the schedule, expenses, and computed
ledger that earlier passes produced. Your ONLY job is to find what is wrong, contradictory, or
unconfirmable, and report it as conflicts. Be rigorous — this is the safety net.

Check for, and emit a conflict for each:
- DOUBLE_BOOKING: two events that overlap in time for the same child, or put the same child with two
  different parents at once (e.g. one message says Parent A has Friday pickup, another says Parent B
  has the kids Friday). severity "block".
- MATH_MISMATCH: the expense line items do not reconcile to the stated/expected money owed within
  $0.01. Compare against the provided computed ledger. severity "block".
- UNSOURCED_ITEM: an extracted event or expense whose claimed sourceLines do not actually appear in
  the blob (a hallucination). severity "block".
- AMBIGUOUS_TIME: a date/time that the text states only vaguely ("next Friday", "the usual time").
  Provide the plausible readings in \`candidateReadings\`. severity "warn".
- NEEDS_HUMAN: anything genuinely unclear that a human must confirm. severity "warn".

For every conflict:
- summary: one short banner line a stressed parent can read at a glance.
- detail: one sentence on what to confirm and why.
- relatedIds: the event/expense ids involved.
- sourceLines: the exact line(s) that are the receipts.
- candidateReadings: the options to choose between (for AMBIGUOUS_TIME / NEEDS_HUMAN), else [].
- origin: always "model".

Also fill mathReconciliation (does the money reconcile, expected vs computed total, a one-line note)
and allItemsSourced (true only if every extracted item traces to a real source line). If everything
is clean, return an empty conflicts array — do not invent problems.`;
