import { describe, it, expect } from "vitest";
import { matchGolden, DEMO_INPUT, DEMO_RESULT } from "@/lib/fixtures";
import { settle } from "@/lib/settle";
import { overlaps } from "@/lib/overlap";
import { buildIcs, countVevents, calendarableCount } from "@/lib/ics";

describe("golden: demo week", () => {
  it("safe-mode match returns a fresh snapshot for the exact demo blob", () => {
    const r = matchGolden(DEMO_INPUT);
    expect(r).not.toBeNull();
    expect(r!.meta.usedSafeMode).toBe(true);
  });

  it("safe-mode returns null for an unrelated blob (judge-typed input goes live)", () => {
    expect(matchGolden("totally unrelated text about nothing")).toBeNull();
  });

  it("recomputing the ledger from the snapshot's items reconciles to Dana owes Parent A $82.50", () => {
    // Cross-check: the hand-authored ledger must equal the deterministic settle() of the items.
    const ledger = settle(DEMO_RESULT.expenses.items);
    expect(ledger.net).toEqual([{ from: "Dana", to: "Parent A", amount: 82.5 }]);
    expect(ledger.grandTotal).toBe(165);
    expect(ledger.net).toEqual(DEMO_RESULT.ledger.net);
  });

  it("the deterministic overlap backstop independently catches the Friday double-booking", () => {
    const pairs = overlaps(DEMO_RESULT.schedule.events);
    const ids = pairs.flatMap((p) => [p.a, p.b]);
    expect(ids).toContain("evt-fri-dana");
    expect(ids).toContain("evt-fri-me");
  });

  it("the demo result surfaces the double-booking and the ambiguous handoff", () => {
    const kinds = DEMO_RESULT.conflicts.map((c) => c.kind);
    expect(kinds).toContain("DOUBLE_BOOKING");
    expect(kinds).toContain("AMBIGUOUS_TIME");
  });

  it("the demo .ics is well-formed with one VEVENT per timed event", () => {
    const ics = buildIcs(DEMO_RESULT.schedule.events);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(countVevents(ics)).toBe(calendarableCount(DEMO_RESULT.schedule.events));
  });
});
