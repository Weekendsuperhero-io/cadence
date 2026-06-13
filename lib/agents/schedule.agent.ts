import { runStructured } from "@/lib/anthropic";
import { ScheduleResultSchema, type ScheduleResult } from "@/lib/schemas";
import { SHARED_SYSTEM } from "@/lib/prompts/shared.system";
import { SCHEDULE_INSTRUCTIONS } from "@/lib/prompts/schedule.prompt";

export function extractSchedule(blob: string): Promise<ScheduleResult> {
  return runStructured({
    schema: ScheduleResultSchema,
    system: [SHARED_SYSTEM, SCHEDULE_INSTRUCTIONS],
    user: blob,
    effort: "medium",
    timeoutMs: 25_000,
  });
}
