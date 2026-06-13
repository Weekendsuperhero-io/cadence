export const SCHEDULE_INSTRUCTIONS = `TASK: Extract every custody, handoff, or kid-logistics EVENT from the blob into the schedule schema.

For each event:
- title: short and neutral, e.g. "Pickup from school", "Soccer practice", "Doctor appointment".
- child: the child's name if specified, otherwise "all".
- parentResponsible: who has the child for this event ("Parent A" / "Parent B" / a named person).
  Use "" only if the text truly does not say.
- start / end: ISO 8601 (YYYY-MM-DDTHH:mm) when date AND time are unambiguous. If only the date is
  clear, use YYYY-MM-DD. If a day is named relatively with no anchor, give a best-effort value and set
  confidence to "low". Leave end "" if not stated.
- location: copy it if stated, else "".
- confidence: "high" for explicit date+time, "medium" for date only, "low" for vague/relative timing.
- sourceLines: the exact line(s) the event was read from.

Only output events that actually appear in the text. Put any one-line caveat in \`notes\` (else "").`;
