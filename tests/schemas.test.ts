import { describe, it, expect } from "vitest";
import { ProcessResultSchema, MessageDraftSchema } from "@/lib/schemas";
import { GOLDENS } from "@/lib/fixtures";

describe("schemas", () => {
  it("every golden snapshot is a valid ProcessResult", () => {
    for (const g of GOLDENS) {
      const r = ProcessResultSchema.safeParse(g.result);
      expect(r.success, r.success ? "" : JSON.stringify(r.error.issues.slice(0, 3))).toBe(true);
    }
  });

  it("model-facing schemas reject hallucinated extra keys (strict mode)", () => {
    const r = MessageDraftSchema.safeParse({
      subject: "",
      body: "",
      tone: "neutral",
      coversItems: [],
      omittedDueToConflict: [],
      sneakyExtraKey: "should be rejected",
    });
    expect(r.success).toBe(false);
  });
});
