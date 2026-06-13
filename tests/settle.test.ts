import { describe, it, expect } from "vitest";
import { settle, round2 } from "@/lib/settle";
import type { Expense } from "@/lib/schemas";

function exp(p: Partial<Expense>): Expense {
  return {
    id: "e",
    description: "",
    amount: 0,
    paidBy: "Parent A",
    splitType: "even",
    owedShares: [],
    date: "",
    confidence: "high",
    sourceLines: [],
    ...p,
  };
}

describe("settle", () => {
  it("nets a simple even split to a single transfer", () => {
    const ledger = settle([
      exp({
        id: "e1",
        amount: 120,
        paidBy: "Parent A",
        owedShares: [
          { person: "Parent A", share: 60 },
          { person: "Parent B", share: 60 },
        ],
      }),
    ]);
    expect(ledger.grandTotal).toBe(120);
    expect(ledger.net).toEqual([{ from: "Parent B", to: "Parent A", amount: 60 }]);
  });

  it("reconciles multiple expenses across two payers", () => {
    const ledger = settle([
      exp({
        id: "e1",
        amount: 100,
        paidBy: "Parent A",
        owedShares: [
          { person: "Parent A", share: 50 },
          { person: "Parent B", share: 50 },
        ],
      }),
      exp({
        id: "e2",
        amount: 40,
        paidBy: "Parent B",
        owedShares: [
          { person: "Parent A", share: 20 },
          { person: "Parent B", share: 20 },
        ],
      }),
    ]);
    // A paid 100 owes 70 => +30 ; B paid 40 owes 70 => -30 ; so B owes A 30.
    expect(ledger.net).toEqual([{ from: "Parent B", to: "Parent A", amount: 30 }]);
    expect(ledger.grandTotal).toBe(140);
  });

  it("net transfers sum to the total imbalance", () => {
    const ledger = settle([
      exp({
        id: "e1",
        amount: 90,
        paidBy: "Parent A",
        owedShares: [
          { person: "Parent A", share: 45 },
          { person: "Parent B", share: 45 },
        ],
      }),
      exp({
        id: "e2",
        amount: 45,
        paidBy: "Parent A",
        owedShares: [{ person: "Parent B", share: 45 }],
      }),
    ]);
    // A paid 135 owes 45 => +90 ; B owes 90 => -90.
    expect(ledger.net).toEqual([{ from: "Parent B", to: "Parent A", amount: 90 }]);
    expect(ledger.net.reduce((s, n) => s + n.amount, 0)).toBe(90);
  });

  it("returns no transfers when everyone is square", () => {
    const ledger = settle([
      exp({
        id: "e1",
        amount: 50,
        paidBy: "Parent A",
        owedShares: [{ person: "Parent A", share: 50 }],
      }),
    ]);
    expect(ledger.net).toEqual([]);
  });

  it("round2 kills floating-point drift", () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(45.005)).toBe(45.01);
  });
});
