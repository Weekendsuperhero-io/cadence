import { describe, it, expect } from "vitest";
import { buildIcs, countVevents, calendarableCount } from "@/lib/ics";
import type { ScheduleEvent } from "@/lib/schemas";

function ev(p: Partial<ScheduleEvent>): ScheduleEvent {
  return {
    id: "e",
    title: "T",
    child: "",
    start: "",
    end: "",
    parentResponsible: "",
    location: "",
    confidence: "high",
    sourceLines: [],
    ...p,
  };
}

const events = [
  ev({
    id: "e1",
    title: "Pickup, from school",
    start: "2026-06-19T15:00",
    end: "2026-06-19T15:30",
    location: "School",
    child: "Leo",
  }),
  ev({ id: "e2", title: "Dentist", start: "2026-06-20", child: "Mia" }), // all-day
  ev({ id: "e3", title: "Vague plan", start: "" }), // not calendarable
];
const ics = buildIcs(events);

describe("buildIcs", () => {
  it("is a well-formed VCALENDAR", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(ics).toContain("VERSION:2.0");
  });

  it("emits exactly one VEVENT per calendarable event", () => {
    expect(countVevents(ics)).toBe(2);
    expect(countVevents(ics)).toBe(calendarableCount(events));
  });

  it("escapes commas in text fields (RFC 5545)", () => {
    expect(ics).toContain("SUMMARY:Pickup\\, from school");
  });

  it("writes DTSTART for both timed and all-day events", () => {
    expect(ics).toContain("DTSTART:20260619T150000");
    expect(ics).toContain("DTEND:20260619T153000");
    expect(ics).toContain("DTSTART;VALUE=DATE:20260620");
  });

  it("uses CRLF line endings", () => {
    expect(ics.includes("\r\n")).toBe(true);
  });
});
