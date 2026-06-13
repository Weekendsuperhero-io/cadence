import type { Conflict } from "@/lib/schemas";
import { Pill } from "@/components/ui/Pill";
import { SourceTrace } from "@/components/SourceTrace";

/** The self-correction showpiece. Populates whenever the model OR the deterministic backstop
 *  found a real contradiction — so on the demo blob it always fires. */
export function ConflictBanner({ conflicts }: { conflicts: Conflict[] }) {
  if (!conflicts.length) {
    return (
      <div className="rounded-2xl border border-accent/20 bg-accent-soft/70 px-5 py-3 text-sm font-medium text-accent backdrop-blur-md">
        ✓ Nothing to confirm — the schedule has no clashes and the money reconciles.
      </div>
    );
  }

  const blocking = conflicts.some((c) => c.severity === "block");
  return (
    <div
      className={`rounded-2xl border px-5 py-4 backdrop-blur-md ${
        blocking ? "border-danger/30 bg-danger-soft/70" : "border-warn/30 bg-warn-soft/70"
      }`}
    >
      <div className="flex items-center gap-2">
        <span aria-hidden className="text-lg">
          ⚠️
        </span>
        <h2 className={`text-sm font-semibold ${blocking ? "text-danger" : "text-warn"}`}>
          {conflicts.length} thing{conflicts.length > 1 ? "s" : ""} to confirm before you send
        </h2>
      </div>
      <ul className="mt-3 space-y-3">
        {conflicts.map((c, i) => (
          <li key={i} className="rounded-xl glass-crystal-soft px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={c.severity === "block" ? "danger" : "warn"}>
                {c.kind.replace(/_/g, " ").toLowerCase()}
              </Pill>
              <span className="text-sm font-medium text-ink">{c.summary}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{c.detail}</p>
            {c.candidateReadings.length > 0 && (
              <ul className="mt-1.5 list-disc pl-5 text-xs text-muted">
                {c.candidateReadings.map((r, j) => (
                  <li key={j}>{r}</li>
                ))}
              </ul>
            )}
            <SourceTrace lines={c.sourceLines} />
          </li>
        ))}
      </ul>
    </div>
  );
}
