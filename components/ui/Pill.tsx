import type { ReactNode } from "react";

type Tone = "muted" | "accent" | "warn" | "danger";

export function Pill({ tone = "muted", children }: { tone?: Tone; children: ReactNode }) {
  const tones: Record<Tone, string> = {
    muted: "bg-paper text-muted border-line",
    accent: "bg-accent-soft text-accent border-accent/20",
    warn: "bg-warn-soft text-warn border-warn/20",
    danger: "bg-danger-soft text-danger border-danger/20",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
