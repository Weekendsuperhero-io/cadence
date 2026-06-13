import type { Ledger, ExpenseResult } from "@/lib/schemas";
import { Card } from "@/components/ui/Card";
import { SourceTrace } from "@/components/SourceTrace";

export function SettleUpCard({ ledger, expenses }: { ledger: Ledger; expenses: ExpenseResult }) {
  return (
    <Card title="Settle-Up" icon="💸">
      {ledger.net.length === 0 ? (
        <p className="text-sm text-muted">No money owed this week.</p>
      ) : (
        <ul className="space-y-1.5">
          {ledger.net.map((n, i) => (
            <li
              key={i}
              className="flex items-baseline justify-between rounded-xl bg-accent-soft/85 px-3 py-2 backdrop-blur-sm glow-hover"
            >
              <span className="text-sm text-ink">
                <span className="font-semibold">{n.from}</span> owes{" "}
                <span className="font-semibold">{n.to}</span>
              </span>
              <span className="text-base font-semibold tabular-nums text-accent">
                ${n.amount.toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {expenses.items.length > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">
            Itemized · ${ledger.grandTotal.toFixed(2)} total
          </div>
          <ul className="space-y-2">
            {expenses.items.map((e) => (
              <li key={e.id} className="rounded-xl glass-crystal-soft px-3 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm text-ink">{e.description}</span>
                  <span className="text-sm tabular-nums text-muted">${e.amount.toFixed(2)}</span>
                </div>
                <div className="text-xs text-muted">
                  paid by {e.paidBy} · {e.splitType.replace(/_/g, " ")}
                </div>
                <SourceTrace lines={e.sourceLines} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
