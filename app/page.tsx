"use client";

import { useState } from "react";
import type { ProcessResult } from "@/lib/schemas";
import { InputPanel } from "@/components/InputPanel";
import { ConflictBanner } from "@/components/ConflictBanner";
import { ScheduleCard } from "@/components/ScheduleCard";
import { SettleUpCard } from "@/components/SettleUpCard";
import { MessageCard } from "@/components/MessageCard";
import { Pill } from "@/components/ui/Pill";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Home() {
  const [blob, setBlob] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ blob }),
      });
      const data = (await res.json()) as { ok: boolean; result?: ProcessResult; error?: string };
      if (data.ok && data.result) {
        setResult(data.result);
      } else {
        setError(data.error ?? "Something went wrong.");
        setResult(null);
      }
    } catch {
      setError("Network error — try again.");
    } finally {
      setLoading(false);
    }
  }

  const conflictedIds = new Set<string>();
  if (result) {
    for (const c of result.conflicts) for (const id of c.relatedIds) conflictedIds.add(id);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Cadence</h1>
          <Pill tone="accent">logistics, not advice</Pill>
          <ThemeToggle />
        </div>
        <p className="mt-1.5 text-sm text-muted">
          Paste the week&apos;s chaos. Get a clean schedule, a fair settle-up, and a neutral message
          you can actually send.
        </p>
      </header>

      <InputPanel blob={blob} setBlob={setBlob} loading={loading} onRun={run} />

      {error && (
        <div className="mt-4 rounded-2xl border border-warn/30 bg-warn-soft px-5 py-3 text-sm text-warn">
          {error}
        </div>
      )}

      {loading && !result && (
        <div className="mt-6 space-y-4">
          <div className="h-16 animate-pulse rounded-2xl bg-line/60" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-52 animate-pulse rounded-2xl bg-line/60" />
            <div className="h-52 animate-pulse rounded-2xl bg-line/60" />
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 space-y-4">
          <ConflictBanner conflicts={result.conflicts} />
          <div className="grid gap-4 sm:grid-cols-2">
            <ScheduleCard schedule={result.schedule} conflictedIds={conflictedIds} />
            <SettleUpCard ledger={result.ledger} expenses={result.expenses} />
          </div>
          <MessageCard message={result.message} />
          {result.meta.usedSafeMode && (
            <p className="text-center text-xs text-muted">· demo snapshot (offline-safe) ·</p>
          )}
          {result.meta.degraded.length > 0 && (
            <p className="text-center text-xs text-warn">
              Some parts couldn&apos;t be parsed: {result.meta.degraded.join(", ")}. The rest is shown
              above.
            </p>
          )}
        </div>
      )}

      <footer className="mt-14 border-t border-line pt-5 text-xs leading-relaxed text-muted">
        <strong className="text-ink">Cadence organizes logistics.</strong> It is not legal,
        financial, mental-health, or relationship advice. It turns messages into a schedule, an
        expense ledger, and a neutral draft you review and send yourself. Always confirm details
        directly with the other parent. Cadence does not make decisions or store your data.
      </footer>
    </main>
  );
}
