import { z } from "zod";

/**
 * Single source of truth for every data shape in Cadence.
 *
 * The per-agent OUTPUT schemas (ScheduleResult, ExpenseResult, ValidationResult,
 * MessageDraft, GraderResult) are sent to Opus 4.8 via `zodOutputFormat`, so they
 * deliberately avoid numeric/length constraints (.min/.max/.length) — those are not
 * supported in the API's JSON-schema mode and we enforce any real bounds in code.
 *
 * `confidence` + `sourceLines` appear on every extracted entity: they are the spine of
 * "nothing is invented — every item traces to a line in the blob."
 */

const Confidence = z.enum(["high", "medium", "low"]);

// ---------------------------------------------------------------- Schedule
export const ScheduleEventSchema = z
  .object({
    id: z.string().describe("Short stable id, e.g. 'evt-1'."),
    title: z.string().describe("Human title, e.g. 'Pickup from school'."),
    child: z.string().describe("Child name, or 'all' if it covers everyone."),
    start: z
      .string()
      .describe("ISO 8601 start if resolvable (YYYY-MM-DDTHH:mm). Empty string if unknown."),
    end: z.string().describe("ISO 8601 end, or empty string if unknown."),
    parentResponsible: z
      .string()
      .describe("Who has the child for this event: 'Parent A', 'Parent B', or a named person."),
    location: z.string().describe("Location, or empty string if unknown."),
    confidence: Confidence,
    sourceLines: z
      .array(z.string())
      .describe("Verbatim line(s) from the blob this event was extracted from."),
  })
  .strict();
export const ScheduleResultSchema = z
  .object({
    events: z.array(ScheduleEventSchema),
    notes: z.string().describe("One-line summary of anything notable; empty string if none."),
  })
  .strict();

// ---------------------------------------------------------------- Expenses
export const OwedShareSchema = z
  .object({
    person: z.string(),
    share: z.number().describe("This person's share of the expense, in USD."),
  })
  .strict();
export const ExpenseSchema = z
  .object({
    id: z.string(),
    description: z.string(),
    amount: z.number().describe("Total amount of the expense in USD."),
    paidBy: z.string().describe("Who paid the full amount up front."),
    splitType: z.enum(["even", "custom", "full_other"]),
    owedShares: z
      .array(OwedShareSchema)
      .describe("How the total breaks down per person. Shares should sum to `amount`."),
    date: z.string().describe("ISO date if resolvable, else empty string."),
    confidence: Confidence,
    sourceLines: z.array(z.string()),
  })
  .strict();
export const ExpenseResultSchema = z
  .object({
    items: z.array(ExpenseSchema),
    notes: z.string(),
  })
  .strict();

// ---------------------------------------------------------------- Ledger (computed by settle.ts, never by the model)
export const LedgerEntrySchema = z
  .object({ from: z.string(), to: z.string(), amount: z.number() })
  .strict();
export const PersonTotalSchema = z
  .object({ person: z.string(), paid: z.number(), owed: z.number() })
  .strict();
export const LedgerSchema = z
  .object({
    net: z.array(LedgerEntrySchema).describe("Minimal 'X owes Y $Z' settle-up."),
    totalsByPerson: z.array(PersonTotalSchema),
    grandTotal: z.number(),
  })
  .strict();

// ---------------------------------------------------------------- Conflicts (the showpiece)
export const ConflictKind = z.enum([
  "DOUBLE_BOOKING",
  "MATH_MISMATCH",
  "UNSOURCED_ITEM",
  "NEEDS_HUMAN",
  "AMBIGUOUS_TIME",
]);
export const ConflictSchema = z
  .object({
    kind: ConflictKind,
    severity: z.enum(["block", "warn", "info"]),
    summary: z.string().describe("One-line banner text."),
    detail: z.string().describe("A sentence explaining what to confirm and why."),
    relatedIds: z.array(z.string()).describe("Event/expense ids involved."),
    sourceLines: z.array(z.string()).describe("The receipts — verbatim source line(s)."),
    candidateReadings: z
      .array(z.string())
      .describe("For ambiguous items: the possible interpretations to choose between."),
    origin: z.enum(["model", "deterministic"]),
  })
  .strict();

// ---------------------------------------------------------------- Validation pass (model)
export const ValidationResultSchema = z
  .object({
    conflicts: z.array(ConflictSchema),
    mathReconciliation: z
      .object({
        reconciles: z.boolean(),
        expectedTotal: z.number(),
        computedTotal: z.number(),
        note: z.string(),
      })
      .strict(),
    allItemsSourced: z.boolean(),
  })
  .strict();

// ---------------------------------------------------------------- Message draft (model)
export const MessageDraftSchema = z
  .object({
    subject: z.string(),
    body: z.string().describe("One neutral, ready-to-send BIFF message. Logistics only — no advice."),
    tone: z.enum(["neutral", "firm-neutral"]),
    coversItems: z.array(z.string()).describe("ids of items addressed in the message."),
    omittedDueToConflict: z
      .array(z.string())
      .describe("ids deliberately left out because they are disputed/unconfirmed."),
  })
  .strict();

// ---------------------------------------------------------------- Top-level assembled result
export const MetaSchema = z
  .object({
    degraded: z.array(z.string()).describe("Names of any agents that fell back."),
    usedSafeMode: z.boolean(),
    timings: z.record(z.string(), z.number()),
  })
  .strict();
export const ProcessResultSchema = z
  .object({
    schedule: ScheduleResultSchema,
    expenses: ExpenseResultSchema,
    ledger: LedgerSchema,
    message: MessageDraftSchema,
    conflicts: z.array(ConflictSchema).describe("Merged model + deterministic conflicts, de-duped."),
    meta: MetaSchema,
  })
  .strict();

// ---------------------------------------------------------------- Grader (rubric.md scorer)
export const GraderResultSchema = z
  .object({
    results: z.array(
      z
        .object({
          id: z.string().describe("Rubric criterion id, e.g. 'R4'."),
          pass: z.boolean(),
          evidence: z.string().describe("One line of evidence from the output or input."),
        })
        .strict(),
    ),
    overall_pass: z.boolean(),
  })
  .strict();

// ---------------------------------------------------------------- Inferred TS types
export type ScheduleEvent = z.infer<typeof ScheduleEventSchema>;
export type ScheduleResult = z.infer<typeof ScheduleResultSchema>;
export type Expense = z.infer<typeof ExpenseSchema>;
export type ExpenseResult = z.infer<typeof ExpenseResultSchema>;
export type LedgerEntry = z.infer<typeof LedgerEntrySchema>;
export type Ledger = z.infer<typeof LedgerSchema>;
export type Conflict = z.infer<typeof ConflictSchema>;
export type ValidationResult = z.infer<typeof ValidationResultSchema>;
export type MessageDraft = z.infer<typeof MessageDraftSchema>;
export type ProcessResult = z.infer<typeof ProcessResultSchema>;
export type GraderResult = z.infer<typeof GraderResultSchema>;
