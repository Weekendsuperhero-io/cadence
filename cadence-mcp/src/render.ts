/**
 * Server-side render of a Cadence ProcessResult into a single self-contained HTML document.
 *
 * This is the v1 inline widget: no JS, no external resources, data baked in. It is a faithful
 * port of the four React cards in `components/` (ConflictBanner, ScheduleCard, SettleUpCard,
 * MessageCard) and the theme in `app/globals.css`. The `.ics` download and clipboard Copy
 * buttons are intentionally dropped (browser-only APIs) — they return in v2 as widget actions.
 *
 * SECURITY: every interpolated value originates from a user blob or model output, so EVERY
 * interpolation goes through `esc()`. This is the one place a real bug could hide.
 */
import type {
  ProcessResult,
  Conflict,
  ScheduleResult,
  Ledger,
  ExpenseResult,
  MessageDraft,
} from "@/lib/schemas";

type Meta = ProcessResult["meta"];

// ----------------------------------------------------------------- helpers

/** HTML-escape text for safe interpolation into element bodies and attribute values. */
function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Ported verbatim from components/ScheduleCard.tsx — pure, no browser deps. */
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

type Tone = "muted" | "accent" | "warn" | "danger";
function pill(tone: Tone, text: string): string {
  return `<span class="c-pill c-pill-${tone}">${esc(text)}</span>`;
}

/** Collapsible "traces to these exact source lines" — mirrors components/SourceTrace.tsx. */
function sourceTrace(lines: string[]): string {
  if (!lines.length) return "";
  const items = lines.map((l) => `<li>“${esc(l)}”</li>`).join("");
  return `<details class="c-src"><summary>source (${lines.length})</summary><ul>${items}</ul></details>`;
}

function card(title: string, icon: string, bodyHtml: string): string {
  return `<section class="c-card">
  <header class="c-card-h"><h2><span aria-hidden="true">${esc(icon)}</span>${esc(title)}</h2></header>
  <div class="c-card-b">${bodyHtml}</div>
</section>`;
}

// ----------------------------------------------------------------- cards

/** The self-correction showpiece — mirrors components/ConflictBanner.tsx. */
function conflictBanner(conflicts: Conflict[]): string {
  if (!conflicts.length) {
    return `<div class="c-banner c-banner-ok">✓ Nothing to confirm — the schedule has no clashes and the money reconciles.</div>`;
  }
  const blocking = conflicts.some((c) => c.severity === "block");
  const rows = conflicts
    .map((c) => {
      const tone: Tone = c.severity === "block" ? "danger" : "warn";
      const kind = c.kind.replace(/_/g, " ").toLowerCase();
      const readings = c.candidateReadings.length
        ? `<ul class="c-readings">${c.candidateReadings.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`
        : "";
      return `<li class="c-conflict">
        <div class="c-conflict-head">${pill(tone, kind)}<span class="c-conflict-sum">${esc(c.summary)}</span></div>
        <p class="c-conflict-detail">${esc(c.detail)}</p>
        ${readings}
        ${sourceTrace(c.sourceLines)}
      </li>`;
    })
    .join("");
  const n = conflicts.length;
  return `<div class="c-banner ${blocking ? "c-banner-block" : "c-banner-warn"}">
    <div class="c-banner-head"><span aria-hidden="true">⚠️</span><h2>${n} thing${n > 1 ? "s" : ""} to confirm before you send</h2></div>
    <ul class="c-banner-list">${rows}</ul>
  </div>`;
}

function scheduleCard(schedule: ScheduleResult, conflictedIds: Set<string>): string {
  const { events } = schedule;
  if (!events.length) return card("Schedule", "🗓", `<p class="c-empty">No events found.</p>`);
  const items = events
    .map((e) => {
      const conflicted = conflictedIds.has(e.id);
      const when = esc(fmtWhen(e.start, e.end)) + (e.location ? ` · ${esc(e.location)}` : "");
      const rightPills =
        (e.parentResponsible ? pill("muted", e.parentResponsible) : "") +
        (e.confidence === "low" ? pill("warn", "unsure") : "");
      const lowerBits =
        (e.child && e.child !== "all" ? `<span class="c-for">for ${esc(e.child)}</span>` : "") +
        (conflicted ? pill("danger", "conflict") : "");
      return `<li class="c-event ${conflicted ? "c-event-conflict" : ""}">
        <div class="c-event-top">
          <div class="c-event-main"><div class="c-event-title">${esc(e.title)}</div><div class="c-event-when">${when}</div></div>
          <div class="c-event-pills">${rightPills}</div>
        </div>
        ${lowerBits ? `<div class="c-event-low">${lowerBits}</div>` : ""}
        ${sourceTrace(e.sourceLines)}
      </li>`;
    })
    .join("");
  return card("Schedule", "🗓", `<ul class="c-list">${items}</ul>`);
}

function settleUpCard(ledger: Ledger, expenses: ExpenseResult): string {
  const net = ledger.net.length
    ? `<ul class="c-net">${ledger.net
        .map(
          (n) =>
            `<li class="c-net-row"><span><strong>${esc(n.from)}</strong> owes <strong>${esc(n.to)}</strong></span><span class="c-net-amt">$${n.amount.toFixed(2)}</span></li>`,
        )
        .join("")}</ul>`
    : `<p class="c-empty">No money owed this week.</p>`;
  const itemized = expenses.items.length
    ? `<div class="c-itemized">
        <div class="c-itemized-h">Itemized · $${ledger.grandTotal.toFixed(2)} total</div>
        <ul class="c-list">${expenses.items
          .map(
            (e) => `<li class="c-expense">
              <div class="c-expense-top"><span>${esc(e.description)}</span><span class="c-expense-amt">$${e.amount.toFixed(2)}</span></div>
              <div class="c-expense-meta">paid by ${esc(e.paidBy)} · ${esc(e.splitType.replace(/_/g, " "))}</div>
              ${sourceTrace(e.sourceLines)}
            </li>`,
          )
          .join("")}</ul>
      </div>`
    : "";
  return card("Settle-Up", "💸", net + itemized);
}

function messageCard(message: MessageDraft): string {
  const subject = message.subject
    ? `<div class="c-msg-subject">Re: ${esc(message.subject)}</div>`
    : "";
  const omittedN = message.omittedDueToConflict.length;
  const omitted = omittedN
    ? `<p class="c-msg-omitted">Left ${omittedN} disputed item${omittedN > 1 ? "s" : ""} out on purpose — it asks about ${omittedN > 1 ? "them" : "it"} instead of assuming.</p>`
    : "";
  return card(
    "Message to send",
    "✉️",
    `${subject}<p class="c-msg-body">${esc(message.body)}</p>${omitted}`,
  );
}

function metaFooter(meta: Meta): string {
  const bits: string[] = [];
  if (meta.usedSafeMode) bits.push("safe mode (snapshot)");
  if (meta.degraded.length) bits.push(`degraded: ${esc(meta.degraded.join(", "))}`);
  if (!bits.length) return "";
  return `<div class="c-meta">${bits.join(" · ")}</div>`;
}

// ----------------------------------------------------------------- document

const STYLE = `
:root{
  --paper:#f7f6f3;--ink:#1e2530;--muted:#5b6675;--line:#e6e3dc;
  --accent:#0d9488;--accent-soft:#ccfbf1;--warn:#b45309;--warn-soft:#fef3c7;
  --danger:#b91c1c;--danger-soft:#fee2e2;--card:#fff;
}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);
  font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased;font-size:14px;line-height:1.45}
.c-root{padding:16px;max-width:840px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.c-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
strong{font-weight:600}
/* card */
.c-card{display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line);
  background:var(--card);border-radius:16px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.c-card-h{display:flex;align-items:center;justify-content:space-between;gap:12px;
  border-bottom:1px solid var(--line);padding:12px 20px}
.c-card-h h2{margin:0;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;letter-spacing:.01em}
.c-card-b{padding:14px 20px}
.c-empty{color:var(--muted);margin:0}
.c-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
/* pills */
.c-pill{display:inline-flex;align-items:center;gap:4px;border:1px solid;border-radius:9999px;
  padding:2px 10px;font-size:12px;font-weight:500;white-space:nowrap}
.c-pill-muted{background:var(--paper);color:var(--muted);border-color:var(--line)}
.c-pill-accent{background:var(--accent-soft);color:var(--accent);border-color:rgba(13,148,136,.2)}
.c-pill-warn{background:var(--warn-soft);color:var(--warn);border-color:rgba(180,83,9,.2)}
.c-pill-danger{background:var(--danger-soft);color:var(--danger);border-color:rgba(185,28,28,.2)}
/* source trace */
.c-src{margin-top:6px;font-size:12px;color:var(--muted)}
.c-src summary{cursor:pointer;user-select:none}
.c-src summary:hover{color:var(--ink)}
.c-src ul{margin:4px 0 0;padding-left:12px;border-left:2px solid var(--line);list-style:none;display:flex;flex-direction:column;gap:4px}
.c-src li{font-style:italic;line-height:1.35}
/* banner */
.c-banner{border-radius:16px;border:1px solid;padding:14px 20px}
.c-banner-ok{border-color:rgba(13,148,136,.2);background:var(--accent-soft);color:var(--accent);font-weight:500;font-size:13px;padding:12px 20px}
.c-banner-block{border-color:rgba(185,28,28,.3);background:var(--danger-soft)}
.c-banner-warn{border-color:rgba(180,83,9,.3);background:var(--warn-soft)}
.c-banner-head{display:flex;align-items:center;gap:8px}
.c-banner-head h2{margin:0;font-size:13px;font-weight:600}
.c-banner-block .c-banner-head h2{color:var(--danger)}
.c-banner-warn .c-banner-head h2{color:var(--warn)}
.c-banner-list{margin:12px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px}
.c-conflict{border:1px solid var(--line);background:var(--card);border-radius:12px;padding:10px 12px}
.c-conflict-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.c-conflict-sum{font-size:14px;font-weight:500}
.c-conflict-detail{margin:4px 0 0;color:var(--muted)}
.c-readings{margin:6px 0 0;padding-left:20px;font-size:12px;color:var(--muted)}
/* schedule */
.c-event{border:1px solid var(--line);background:var(--paper);border-radius:12px;padding:10px 12px}
.c-event-conflict{border-color:rgba(185,28,28,.3);background:var(--danger-soft)}
.c-event-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.c-event-main{min-width:0}
.c-event-title{font-weight:500}
.c-event-when{font-size:12px;color:var(--muted)}
.c-event-pills{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0}
.c-event-low{margin-top:4px;display:flex;align-items:center;gap:8px}
.c-for{font-size:12px;color:var(--muted)}
/* settle */
.c-net{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.c-net-row{display:flex;align-items:baseline;justify-content:space-between;background:var(--accent-soft);border-radius:12px;padding:8px 12px}
.c-net-amt{font-size:16px;font-weight:600;color:var(--accent);font-variant-numeric:tabular-nums}
.c-itemized{margin-top:16px}
.c-itemized-h{margin-bottom:6px;font-size:12px;font-weight:500;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.c-expense{border:1px solid var(--line);background:var(--paper);border-radius:12px;padding:8px 12px}
.c-expense-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.c-expense-amt{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
.c-expense-meta{font-size:12px;color:var(--muted)}
/* message */
.c-msg-subject{margin-bottom:8px;font-size:12px;font-weight:500;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.c-msg-body{white-space:pre-wrap;border:1px solid var(--line);background:var(--paper);border-radius:12px;padding:12px;margin:0;line-height:1.55}
.c-msg-omitted{margin:8px 0 0;font-size:12px;color:var(--muted)}
/* meta */
.c-meta{font-size:12px;color:var(--muted);text-align:center}
`;

/** Render a full, self-contained HTML document for the inline widget. */
export function renderResultHtml(result: ProcessResult): string {
  const conflictedIds = new Set<string>(result.conflicts.flatMap((c) => c.relatedIds));
  const body = `<div class="c-root">
    ${conflictBanner(result.conflicts)}
    <div class="c-grid">
      ${scheduleCard(result.schedule, conflictedIds)}
      ${settleUpCard(result.ledger, result.expenses)}
    </div>
    ${messageCard(result.message)}
    ${metaFooter(result.meta)}
  </div>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Cadence</title>
<style>${STYLE}</style>
</head>
<body>${body}</body>
</html>`;
}

/** Plain-text gist for hosts that don't render the widget (fallback content block). */
export function shortPlainSummary(result: ProcessResult): string {
  const lines: string[] = [];
  const n = result.conflicts.length;
  lines.push(n ? `Cadence — ${n} thing${n > 1 ? "s" : ""} to confirm before you send.` : "Cadence — nothing to confirm; schedule is clean and the money reconciles.");

  if (result.schedule.events.length) {
    lines.push("", "Schedule:");
    for (const e of result.schedule.events) {
      const where = e.location ? ` · ${e.location}` : "";
      const who = e.parentResponsible ? ` (${e.parentResponsible})` : "";
      lines.push(`  • ${e.title} — ${fmtWhen(e.start, e.end)}${where}${who}`);
    }
  }

  lines.push("", "Settle-up:");
  if (result.ledger.net.length) {
    for (const x of result.ledger.net) lines.push(`  • ${x.from} owes ${x.to} $${x.amount.toFixed(2)}`);
  } else {
    lines.push("  • No money owed this week.");
  }

  if (n) {
    lines.push("", "To confirm:");
    for (const c of result.conflicts) lines.push(`  • [${c.kind}] ${c.summary}`);
  }

  lines.push("", `Message (Re: ${result.message.subject}):`, result.message.body);
  return lines.join("\n");
}
