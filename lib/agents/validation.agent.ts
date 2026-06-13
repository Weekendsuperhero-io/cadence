import { runStructured } from "@/lib/anthropic";
import {
  ValidationResultSchema,
  type ValidationResult,
  type ScheduleResult,
  type ExpenseResult,
  type Ledger,
} from "@/lib/schemas";
import { SHARED_SYSTEM } from "@/lib/prompts/shared.system";
import { VALIDATION_INSTRUCTIONS } from "@/lib/prompts/validation.prompt";

/** The cross-check pass — the self-correction showpiece. Runs at effort "high". */
export function validate(
  blob: string,
  schedule: ScheduleResult,
  expenses: ExpenseResult,
  ledger: Ledger,
): Promise<ValidationResult> {
  const extracted = JSON.stringify({ schedule, expenses, computedLedger: ledger }, null, 2);
  return runStructured({
    schema: ValidationResultSchema,
    system: [SHARED_SYSTEM, VALIDATION_INSTRUCTIONS],
    user: `${blob}\n\n=== EXTRACTED ARTIFACTS (verify these against the blob above) ===\n${extracted}`,
    // "medium" keeps a conflict-dense live run comfortably under Vercel's 60s function limit;
    // the deterministic overlap/math backstop guarantees conflicts are caught regardless.
    effort: "medium",
    timeoutMs: 25_000,
  });
}
