import { runStructured } from "@/lib/anthropic";
import { MessageDraftSchema, type MessageDraft } from "@/lib/schemas";
import { SHARED_SYSTEM } from "@/lib/prompts/shared.system";
import { COMMS_INSTRUCTIONS } from "@/lib/prompts/comms.prompt";

/** Draft one neutral BIFF message. `summary` is the reconciled schedule + ledger + deterministic conflicts. */
export function draftMessage(blob: string, summary: string): Promise<MessageDraft> {
  return runStructured({
    schema: MessageDraftSchema,
    system: [SHARED_SYSTEM, COMMS_INSTRUCTIONS],
    user: `${blob}\n\n=== RECONCILED SUMMARY (use this; do not contradict it) ===\n${summary}`,
    effort: "medium",
    timeoutMs: 25_000,
  });
}
