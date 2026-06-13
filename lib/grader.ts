import { runStructured } from "@/lib/anthropic";
import { GraderResultSchema, type GraderResult, type ProcessResult } from "@/lib/schemas";

const GRADER_SYSTEM = `You are a strict, non-lenient grader for Cadence, a co-parenting logistics tool.
You receive a rubric, the input blob, a candidate structured output, and a set of code-computed facts.

For EACH rubric criterion (R1, R2, ...), decide pass or fail and give ONE line of evidence quoted from
the candidate output or the input blob.
- For any criterion whose text begins with "computed:", DEFER to the provided code-computed facts — do
  not independently re-derive math or calendar correctness (a hallucinating grader must not be able to
  pass genuinely broken math).
- Be skeptical. If you cannot find positive evidence for a criterion, mark it fail.
- overall_pass is true only if every criterion passes.

Return ONLY JSON matching the schema.`;

/**
 * Grade one candidate ProcessResult against rubric.md. `computed` carries deterministic verdicts for
 * the criteria marked "computed:" so the grader defers to code on math/calendar/schema correctness.
 */
export function gradeAgainstRubric(opts: {
  rubric: string;
  blob: string;
  result: ProcessResult;
  computed: Record<string, boolean>;
}): Promise<GraderResult> {
  const user = [
    `=== RUBRIC ===\n${opts.rubric}`,
    `=== INPUT BLOB ===\n${opts.blob}`,
    `=== CANDIDATE OUTPUT (JSON) ===\n${JSON.stringify(opts.result, null, 2)}`,
    `=== CODE-COMPUTED FACTS (defer to these for "computed:" criteria) ===\n${JSON.stringify(opts.computed, null, 2)}`,
  ].join("\n\n");

  return runStructured({
    schema: GraderResultSchema,
    system: [GRADER_SYSTEM],
    user,
    effort: "high",
    maxTokens: 8000,
    timeoutMs: 60_000,
  });
}
