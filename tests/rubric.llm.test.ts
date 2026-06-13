import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { gradeAgainstRubric } from "@/lib/grader";
import { matchGolden, DEMO_INPUT, CLEAN_INPUT } from "@/lib/fixtures";
import { ProcessResultSchema, type ProcessResult } from "@/lib/schemas";
import { settle } from "@/lib/settle";
import { overlaps } from "@/lib/overlap";
import { buildIcs, countVevents, calendarableCount } from "@/lib/ics";

const RUBRIC = readFileSync(new URL("../rubric.md", import.meta.url), "utf8");
// The pipeline always feeds the model a reference date; grade against the same anchor so relative
// dates ("Saturday") resolved to ISO are judged as resolution, not invention (matches the snapshots).
const REF = "Reference date (today): 2026-06-15";

/** Deterministic verdicts for the rubric's "computed:" criteria (R1/R4/R6/R7). The grader defers to
 *  these so a hallucinating grader cannot pass genuinely broken schema/calendar/math output. */
function computeFacts(result: ProcessResult): Record<string, boolean> {
  const r1 = ProcessResultSchema.safeParse(result).success;

  const ovl = overlaps(result.schedule.events);
  const flagged = new Set(
    result.conflicts
      .filter((c) => c.kind === "DOUBLE_BOOKING")
      .map((c) => [...c.relatedIds].sort().join(",")),
  );
  const r4 = ovl.every((p) => flagged.has([p.a, p.b].sort().join(",")));

  const ics = buildIcs(result.schedule.events);
  const r6 =
    ics.includes("BEGIN:VCALENDAR") &&
    countVevents(ics) === calendarableCount(result.schedule.events);

  const ledger = settle(result.expenses.items);
  const r7 = JSON.stringify(ledger.net) === JSON.stringify(result.ledger.net);

  return { R1: r1, R4: r4, R6: r6, R7: r7 };
}

// Gated: only runs when a key is present. `npm test` (deterministic) stays green without one.
describe.skipIf(!process.env.ANTHROPIC_API_KEY)("rubric (LLM-graded)", () => {
  it(
    "demo snapshot passes every rubric criterion (and surfaces the conflict)",
    async () => {
      const result = matchGolden(DEMO_INPUT)!;
      const computed = computeFacts(result);
      expect(computed).toEqual({ R1: true, R4: true, R6: true, R7: true });

      const g = await gradeAgainstRubric({ rubric: RUBRIC, blob: `${REF}\n\n${DEMO_INPUT}`, result, computed });
      const fails = g.results.filter((r) => !r.pass).map((r) => `${r.id}: ${r.evidence}`);
      expect(g.overall_pass, `failing: ${fails.join(" | ")}`).toBe(true);
    },
    120_000,
  );

  it(
    "clean snapshot passes every rubric criterion (no conflicts)",
    async () => {
      const result = matchGolden(CLEAN_INPUT)!;
      const computed = computeFacts(result);

      const g = await gradeAgainstRubric({ rubric: RUBRIC, blob: `${REF}\n\n${CLEAN_INPUT}`, result, computed });
      const fails = g.results.filter((r) => !r.pass).map((r) => `${r.id}: ${r.evidence}`);
      expect(g.overall_pass, `failing: ${fails.join(" | ")}`).toBe(true);
    },
    120_000,
  );
});
