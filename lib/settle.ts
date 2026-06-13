import type { Expense, Ledger, LedgerEntry } from "@/lib/schemas";

/** Round to cents — kills floating-point drift so the demo math is exact. */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Deterministic settle-up. The expense AGENT only extracts line items + per-person
 * shares; THIS code nets them into the minimal "X owes Y $Z" set. The ledger is
 * therefore always arithmetically correct on stage, regardless of any model wobble.
 *
 * Net balance per person = (total they paid up front) - (total of their shares).
 * Positive => others owe them. We greedily match debtors to creditors.
 */
export function settle(expenses: Expense[]): Ledger {
  const paid = new Map<string, number>();
  const owed = new Map<string, number>();
  const people = new Set<string>();

  for (const e of expenses) {
    people.add(e.paidBy);
    paid.set(e.paidBy, (paid.get(e.paidBy) ?? 0) + e.amount);
    for (const s of e.owedShares) {
      people.add(s.person);
      owed.set(s.person, (owed.get(s.person) ?? 0) + s.share);
    }
  }

  const balances = [...people].map((person) => ({
    person,
    bal: round2((paid.get(person) ?? 0) - (owed.get(person) ?? 0)),
  }));

  const creditors = balances
    .filter((b) => b.bal > 0.005)
    .map((b) => ({ ...b }))
    .sort((a, b) => b.bal - a.bal || a.person.localeCompare(b.person));
  const debtors = balances
    .filter((b) => b.bal < -0.005)
    .map((b) => ({ person: b.person, bal: -b.bal }))
    .sort((a, b) => b.bal - a.bal || a.person.localeCompare(b.person));

  const net: LedgerEntry[] = [];
  let ci = 0;
  let di = 0;
  // Bounded loop — each step settles at least one side.
  let guard = creditors.length + debtors.length + 1;
  while (ci < creditors.length && di < debtors.length && guard-- > 0) {
    const c = creditors[ci];
    const d = debtors[di];
    const amount = round2(Math.min(c.bal, d.bal));
    if (amount > 0) net.push({ from: d.person, to: c.person, amount });
    c.bal = round2(c.bal - amount);
    d.bal = round2(d.bal - amount);
    if (c.bal <= 0.005) ci++;
    if (d.bal <= 0.005) di++;
  }

  const totalsByPerson = [...people]
    .sort((a, b) => a.localeCompare(b))
    .map((person) => ({
      person,
      paid: round2(paid.get(person) ?? 0),
      owed: round2(owed.get(person) ?? 0),
    }));

  const grandTotal = round2(expenses.reduce((sum, e) => sum + e.amount, 0));

  return { net, totalsByPerson, grandTotal };
}
