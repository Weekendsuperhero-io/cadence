"use client";

import type { ScheduleResult } from "@/lib/schemas";
import { buildIcs } from "@/lib/ics";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { Button } from "@/components/ui/Button";
import { SourceTrace } from "@/components/SourceTrace";

function fmtWhen(start: string, end: string): string {
  if (!start) return "Time TBD";
  const hasTime = start.includes("T");
  const d = new Date(hasTime ? start : `${start}T00:00`);
  if (Number.isNaN(d.getTime())) return start;
  const date = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  if (!hasTime) return date;
  const t = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  let range = t;
  if (end && end.includes("T")) {
    const e = new Date(end);
    if (!Number.isNaN(e.getTime())) {
      range = `${t}–${e.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    }
  }
  return `${date} · ${range}`;
}

export function ScheduleCard({
  schedule,
  conflictedIds,
}: {
  schedule: ScheduleResult;
  conflictedIds: Set<string>;
}) {
  const { events } = schedule;
  const calendarable = events.filter((e) => e.start).length;

  function download() {
    const ics = buildIcs(events);
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "cadence-week.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card
      title="Schedule"
      icon="🗓"
      action={
        <Button
          variant="ghost"
          className="px-3 py-1.5 text-xs"
          disabled={!calendarable}
          onClick={download}
        >
          ↓ .ics
        </Button>
      }
    >
      {events.length === 0 ? (
        <p className="text-sm text-muted">No events found.</p>
      ) : (
        <ul className="space-y-3">
          {events.map((e) => {
            const conflicted = conflictedIds.has(e.id);
            return (
              <li
                key={e.id}
                className={`rounded-xl border px-3 py-2.5 ${
                  conflicted ? "border-danger/30 bg-danger-soft/80 backdrop-blur-sm" : "glass-crystal-soft"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink">{e.title}</div>
                    <div className="text-xs text-muted">
                      {fmtWhen(e.start, e.end)}
                      {e.location ? ` · ${e.location}` : ""}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {e.parentResponsible ? <Pill tone="muted">{e.parentResponsible}</Pill> : null}
                    {e.confidence === "low" ? <Pill tone="warn">unsure</Pill> : null}
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  {e.child && e.child !== "all" ? (
                    <span className="text-xs text-muted">for {e.child}</span>
                  ) : null}
                  {conflicted ? <Pill tone="danger">conflict</Pill> : null}
                </div>
                <SourceTrace lines={e.sourceLines} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
