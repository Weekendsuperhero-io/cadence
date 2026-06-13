"use client";

import { useState } from "react";
import type { MessageDraft } from "@/lib/schemas";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function MessageCard({ message }: { message: MessageDraft }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — no-op */
    }
  }

  return (
    <Card
      title="Message to send"
      icon="✉️"
      action={
        <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={copy}>
          {copied ? "Copied ✓" : "Copy"}
        </Button>
      }
    >
      {message.subject ? (
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Re: {message.subject}
        </div>
      ) : null}
      <p className="whitespace-pre-wrap rounded-xl border border-line bg-paper px-3 py-3 text-sm leading-relaxed text-ink">
        {message.body}
      </p>
      {message.omittedDueToConflict.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Left {message.omittedDueToConflict.length} disputed item
          {message.omittedDueToConflict.length > 1 ? "s" : ""} out on purpose — it asks about{" "}
          {message.omittedDueToConflict.length > 1 ? "them" : "it"} instead of assuming.
        </p>
      )}
    </Card>
  );
}
