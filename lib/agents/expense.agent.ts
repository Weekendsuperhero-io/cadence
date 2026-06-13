import { runStructured } from "@/lib/anthropic";
import { ExpenseResultSchema, type ExpenseResult } from "@/lib/schemas";
import { SHARED_SYSTEM } from "@/lib/prompts/shared.system";
import { EXPENSE_INSTRUCTIONS } from "@/lib/prompts/expense.prompt";

export function extractExpenses(blob: string): Promise<ExpenseResult> {
  return runStructured({
    schema: ExpenseResultSchema,
    system: [SHARED_SYSTEM, EXPENSE_INSTRUCTIONS],
    user: blob,
    effort: "medium",
    timeoutMs: 25_000,
  });
}
