"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { GOLDENS } from "@/lib/fixtures";

export function InputPanel({
  blob,
  setBlob,
  loading,
  onRun,
}: {
  blob: string;
  setBlob: (s: string) => void;
  loading: boolean;
  onRun: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-sm">
      <textarea
        value={blob}
        onChange={(e) => setBlob(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && blob.trim() && !loading) onRun();
        }}
        placeholder="Paste the week's texts, emails, and notes here…  (⌘/Ctrl + Enter to untangle)"
        rows={8}
        className="w-full resize-y rounded-xl border border-line bg-paper px-4 py-3 text-sm leading-relaxed text-ink outline-none placeholder:text-muted focus:border-accent"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={onRun} disabled={loading || !blob.trim()}>
          {loading ? "Untangling…" : "Untangle"}
        </Button>
        <div className="relative">
          <Button variant="ghost" onClick={() => setOpen((o) => !o)}>
            Load demo blob ▾
          </Button>
          {open && (
            <div className="absolute z-10 mt-1 w-72 overflow-hidden rounded-xl border border-line bg-card shadow-lg">
              {GOLDENS.map((g) => (
                <button
                  key={g.id}
                  className="block w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-paper"
                  onClick={() => {
                    setBlob(g.input);
                    setOpen(false);
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {blob.trim() ? (
          <button className="text-xs text-muted hover:text-ink" onClick={() => setBlob("")}>
            clear
          </button>
        ) : null}
      </div>
    </div>
  );
}
