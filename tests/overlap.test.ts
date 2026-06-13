import { describe, it, expect } from "vitest";
import { overlaps } from "@/lib/overlap";
import type { ScheduleEvent } from "@/lib/schemas";

function ev(p: Partial<ScheduleEvent>): ScheduleEvent {
  return {
    id: "e",
    title: "T",
    child: "all",
    start: "",
    end: "",
    parentResponsible: "",
    location: "",
    confidence: "high",
    sourceLines: [],
    ...p,
  };
}

describe("overlaps", () => {
  it("flags two events that compete for the same child at the same time", () => {
    const pairs = overlaps([
      ev({
        id: "e1",
        title: "Parent A pickup",
        child: "Leo",
        parentResponsible: "Parent A",
        start: "2026-06-19T15:00",
        end: "2026-06-19T16:00",
        sourceLines: ["A: I'll grab Leo Friday at 3"],
      }),
      ev({
        id: "e2",
        title: "Parent B has the game",
        child: "Leo",
        parentResponsible: "Parent B",
        start: "2026-06-19T15:30",
        end: "2026-06-19T17:00",
        sourceLines: ["B: I've got the kids this Friday for the game"],
      }),
    ]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].a).toBe("e1");
    expect(pairs[0].b).toBe("e2");
    expect(pairs[0].sourceLines).toHaveLength(2);
  });

  it("does not flag back-to-back, non-overlapping events", () => {
    const pairs = overlaps([
      ev({
        id: "e1",
        child: "Leo",
        parentResponsible: "Parent A",
        start: "2026-06-19T15:00",
        end: "2026-06-19T16:00",
      }),
      ev({
        id: "e2",
        child: "Leo",
        parentResponsible: "Parent A",
        start: "2026-06-19T17:00",
        end: "2026-06-19T18:00",
      }),
    ]);
    expect(pairs).toHaveLength(0);
  });

  it("ignores events with no parseable time", () => {
    const pairs = overlaps([ev({ id: "e1", start: "" }), ev({ id: "e2", start: "" })]);
    expect(pairs).toHaveLength(0);
  });
});
