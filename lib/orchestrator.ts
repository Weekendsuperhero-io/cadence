import { extractSchedule } from "@/lib/agents/schedule.agent";
import { extractExpenses } from "@/lib/agents/expense.agent";
import { draftMessage } from "@/lib/agents/comms.agent";
import { validate } from "@/lib/agents/validation.agent";
import { settle, round2 } from "@/lib/settle";
import { overlaps, type OverlapPair } from "@/lib/overlap";
import { withTimeout } from "@/lib/timeout";
import type {
  ScheduleResult,
  ExpenseResult,
  ValidationResult,
  MessageDraft,
  Ledger,
  Conflict,
  ProcessResult,
} from "@/lib/schemas";

const EMPTY_SCHEDULE: ScheduleResult = { events: [], notes: "" };
const EMPTY_EXPENSES: ExpenseResult = { items: [], notes: "" };
const EMPTY_VALIDATION: ValidationResult = {
  conflicts: [],
  mathReconciliation: { reconciles: true, expectedTotal: 0, computedTotal: 0, note: "" },
  allItemsSourced: true,
};
function fallbackMessage(): MessageDraft {
  return {
    subject: "This week's logistics",
    body: "(Cadence could not draft the message automatically — please review the schedule and settle-up above and send a quick confirmation.)",
    tone: "neutral",
    coversItems: [],
    omittedDueToConflict: [],
  };
}

const FAIL: unique symbol = Symbol("cadence-agent-fail");

/** Per-agent hard ceiling. Default 28s keeps the web app under Vercel's 60s for two stages;
 *  long-running hosts (cadence-mcp) raise it via CADENCE_AGENT_TIMEOUT_MS (no Vercel limit). */
const GUARD_MS = process.env.CADENCE_AGENT_TIMEOUT_MS
  ? Number(process.env.CADENCE_AGENT_TIMEOUT_MS) + 5_000
  : 28_000;

/**
 * Run an agent with a HARD ceiling (so two sequential stages stay under Vercel's 60s limit
 * even if the SDK timeout retries), falling back + recording degradation on timeout or error.
 */
async function guard<T>(
  name: string,
  run: () => Promise<T>,
  fallback: T,
  degraded: string[],
): Promise<T> {
  const r = await withTimeout<T | typeof FAIL>(
    run().catch(() => FAIL),
    GUARD_MS,
    FAIL,
  );
  if (r === FAIL) {
    degraded.push(name);
    return fallback;
  }
  return r;
}

/** Deterministic conflicts — the backstop. These run in code, so the banner is never empty
 *  when a real time-overlap or broken split exists, even if the validation agent misses it. */
function deterministicConflicts(expenses: ExpenseResult, overlapPairs: OverlapPair[]): Conflict[] {
  const out: Conflict[] = [];
  for (const p of overlapPairs) {
    out.push({
      kind: "DOUBLE_BOOKING",
      severity: "block",
      summary: `Possible double-booking: "${p.aTitle}" overlaps "${p.bTitle}"`,
      detail: "Two events claim the same child at the same time. Confirm which one is correct.",
      relatedIds: [p.a, p.b],
      sourceLines: p.sourceLines,
      candidateReadings: [],
      origin: "deterministic",
    });
  }
  for (const e of expenses.items) {
    if (!e.owedShares.length) continue;
    const sum = round2(e.owedShares.reduce((s, x) => s + x.share, 0));
    if (Math.abs(sum - round2(e.amount)) > 0.01) {
      out.push({
        kind: "MATH_MISMATCH",
        severity: "block",
        summary: `"${e.description}" shares ($${sum}) don't add up to the total ($${round2(e.amount)})`,
        detail: "The per-person shares do not sum to the expense total. Confirm the split before settling.",
        relatedIds: [e.id],
        sourceLines: e.sourceLines,
        candidateReadings: [],
        origin: "deterministic",
      });
    }
  }
  return out;
}

const conflictKey = (c: Conflict) => `${c.kind}:${[...c.relatedIds].sort().join(",")}`;

/** Merge model + deterministic conflicts. Deterministic first, model overrides on the same key
 *  (richer prose) — so a real conflict always appears, and we never double-count it. */
function mergeConflicts(model: Conflict[], deterministic: Conflict[]): Conflict[] {
  const byKey = new Map<string, Conflict>();
  for (const c of deterministic) byKey.set(conflictKey(c), c);
  for (const c of model) byKey.set(conflictKey(c), c);
  return [...byKey.values()];
}

function summarize(schedule: ScheduleResult, ledger: Ledger, conflicts: Conflict[]): string {
  const sched = schedule.events.length
    ? schedule.events
        .map((e) => `- ${e.title} | ${e.child} | ${e.start || "time TBD"} | ${e.parentResponsible || "?"}`)
        .join("\n")
    : "- (no events)";
  const money = ledger.net.length
    ? ledger.net.map((n) => `- ${n.from} owes ${n.to} $${n.amount.toFixed(2)}`).join("\n")
    : "- No money owed.";
  const conf = conflicts.length
    ? conflicts.map((c) => `- (${c.kind}) ${c.summary} [ids: ${c.relatedIds.join(", ")}]`).join("\n")
    : "- None.";
  return `SCHEDULE:\n${sched}\n\nSETTLE-UP:\n${money}\n\nCONFLICTS — do NOT confirm these; ask a short neutral question instead:\n${conf}`;
}

/**
 * The full pipeline: parallel extract -> deterministic enrich -> parallel synthesize+validate.
 * Depth is 2 model round-trips (4 calls wide), so wall-clock ~= 2x a single Opus call.
 */
export async function runPipeline(blob: string, referenceDate: string): Promise<ProcessResult> {
  const t0 = Date.now();
  const degraded: string[] = [];
  const timings: Record<string, number> = {};
  const wrapped = `Reference date (today): ${referenceDate}\n\n=== BLOB ===\n${blob}`;

  // Stage A — parallel extraction
  const aStart = Date.now();
  const [schedule, expenses] = await Promise.all([
    guard("schedule", () => extractSchedule(wrapped), EMPTY_SCHEDULE, degraded),
    guard("expenses", () => extractExpenses(wrapped), EMPTY_EXPENSES, degraded),
  ]);
  timings.extract = Date.now() - aStart;

  // Stage B — deterministic enrich (our code, no API)
  const ledger = settle(expenses.items);
  const overlapPairs = overlaps(schedule.events);
  const detConflicts = deterministicConflicts(expenses, overlapPairs);
  const summary = summarize(schedule, ledger, detConflicts);

  // Stage C — parallel synthesize (comms) + validate
  const cStart = Date.now();
  const [message, validation] = await Promise.all([
    guard("message", () => draftMessage(wrapped, summary), fallbackMessage(), degraded),
    guard("validation", () => validate(wrapped, schedule, expenses, ledger), EMPTY_VALIDATION, degraded),
  ]);
  timings.synthesize = Date.now() - cStart;

  const conflicts = mergeConflicts(validation.conflicts, detConflicts);
  timings.total = Date.now() - t0;

  return {
    schedule,
    expenses,
    ledger,
    message,
    conflicts,
    meta: { degraded, usedSafeMode: false, timings },
  };
}
