import type { ScheduleEvent } from "@/lib/schemas";

/** Escape a value for an RFC 5545 text field. */
function escapeText(v: string): string {
  return v
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Parse an ISO-ish string into ICS date/date-time parts. Returns null if unparseable. */
function icsDate(iso: string): { value: string; isDate: boolean } | null {
  const m = iso.match(/(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return null;
  const [, y, mo, d, hh, mm, ss] = m;
  if (hh && mm) return { value: `${y}${mo}${d}T${hh}${mm}${ss ?? "00"}`, isDate: false };
  return { value: `${y}${mo}${d}`, isDate: true };
}

/**
 * Build an RFC 5545 .ics calendar from extracted schedule events. Pure + deterministic
 * (no network, no Date.now). One VEVENT per event that has a parseable start.
 */
export function buildIcs(events: ScheduleEvent[]): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cadence//Co-Parenting Logistics//EN",
    "CALSCALE:GREGORIAN",
  ];

  for (const e of events) {
    const start = icsDate(e.start);
    if (!start) continue; // no usable time anchor -> not a calendar event
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${escapeText(e.id)}@cadence.app`);
    lines.push(`SUMMARY:${escapeText(e.title)}`);
    if (start.isDate) {
      lines.push(`DTSTART;VALUE=DATE:${start.value}`);
    } else {
      lines.push(`DTSTART:${start.value}`);
      const end = e.end ? icsDate(e.end) : null;
      if (end && !end.isDate) lines.push(`DTEND:${end.value}`);
    }
    if (e.location) lines.push(`LOCATION:${escapeText(e.location)}`);
    const desc = [
      e.child ? `Child: ${e.child}` : "",
      e.parentResponsible ? `With: ${e.parentResponsible}` : "",
    ]
      .filter(Boolean)
      .join(" / ");
    if (desc) lines.push(`DESCRIPTION:${escapeText(desc)}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/** Count VEVENT blocks — used by tests to assert one event per calendar entry. */
export function countVevents(ics: string): number {
  return (ics.match(/BEGIN:VEVENT/g) ?? []).length;
}

/** How many of these events are calendarable (have a parseable start). */
export function calendarableCount(events: ScheduleEvent[]): number {
  return events.filter((e) => icsDate(e.start) !== null).length;
}
