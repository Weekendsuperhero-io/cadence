export const EXPENSE_INSTRUCTIONS = `TASK: Extract every shared/child-related EXPENSE from the blob into the expense schema.

For each expense:
- description: what it was, e.g. "Soccer cleats", "Co-pay", "Halloween costume".
- amount: the TOTAL dollar amount (a number, USD).
- paidBy: who paid the full amount up front ("Parent A" / "Parent B" / a named person).
- splitType: "even" (split 50/50), "custom" (explicit unequal split), or "full_other" (the other
  parent owes the whole thing).
- owedShares: how the total breaks down PER PERSON. The shares should sum to \`amount\`. For an even
  split of $120 between two parents, emit two shares of 60 each. For "you owe half of $90", emit the
  payer's 45 and the other parent's 45.
- date: ISO date if resolvable, else "".
- confidence: "high" if amount and who-pays-what are explicit; lower if you had to infer the split.
- sourceLines: the exact line(s) the expense came from.

Do NOT compute the final settle-up — only the per-expense line items and shares. A deterministic
step nets them. Only include amounts that appear in the text. Put any caveat in \`notes\` (else "").`;
