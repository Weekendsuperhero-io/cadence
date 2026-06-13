import type { ProcessResult } from "@/lib/schemas";

/**
 * Golden fixtures: realistic, lightly-fictionalized messy blobs (no real family names) plus a
 * precomputed, committed ProcessResult snapshot for each. In Safe Mode, a pasted blob that matches
 * a golden is served from its snapshot with ZERO API calls — instant, deterministic, offline-safe.
 *
 * The DEMO blob carries the planted contradictions that drive the live self-catch beat:
 *   - a real DOUBLE_BOOKING (both parents plan Friday pickup)
 *   - an AMBIGUOUS_TIME ("the usual handoff next Friday, same as always")
 * Reference week: Monday 2026-06-15.
 */

export interface Golden {
  id: string;
  label: string;
  input: string;
  result: ProcessResult;
}

const DEMO_INPUT = `Sorting out next week with Dana (co-parent). Kids are Leo (8) and Mia (5). Today is Monday.

Dana (text, Mon): I can't do Tuesday pickup this week — can we swap to Thursday? Also Leo has soccer Wednesday at 5pm at Potrero field.
Dana (text, Mon): I'll grab both kids Friday after school, around 3.

Me (note): Wait — I'm taking the kids this Friday for Mia's recital. I'm picking them up at school at 3:30, recital is at 6.

Forwarded email — Soccer Club: Cleats order closes Friday. Leo's pair is $120. Please split the cost with your co-parent.
Me (note): I paid the $120 cleats and the $45 recital costume. Dana owes half of the cleats, and we agreed to split the costume 50/50.

Dana (text, Wed): can you do the usual handoff next Friday? same as always.`;

const DEMO_RESULT = {
  schedule: {
    events: [
      {
        id: "evt-thu",
        title: "School pickup (swapped Tue → Thu)",
        child: "all",
        start: "2026-06-18",
        end: "",
        parentResponsible: "Dana",
        location: "",
        confidence: "medium",
        sourceLines: ["Dana (text, Mon): I can't do Tuesday pickup this week — can we swap to Thursday?"],
      },
      {
        id: "evt-soccer",
        title: "Soccer practice",
        child: "Leo",
        start: "2026-06-17T17:00",
        end: "2026-06-17T18:00",
        parentResponsible: "Dana",
        location: "Potrero field",
        confidence: "high",
        sourceLines: ["Also Leo has soccer Wednesday at 5pm at Potrero field."],
      },
      {
        id: "evt-fri-dana",
        title: "Friday pickup",
        child: "all",
        start: "2026-06-19T15:00",
        end: "2026-06-19T18:00",
        parentResponsible: "Dana",
        location: "school",
        confidence: "medium",
        sourceLines: ["Dana (text, Mon): I'll grab both kids Friday after school, around 3."],
      },
      {
        id: "evt-fri-me",
        title: "Friday pickup for Mia's recital",
        child: "all",
        start: "2026-06-19T15:30",
        end: "2026-06-19T18:00",
        parentResponsible: "Parent A",
        location: "school",
        confidence: "medium",
        sourceLines: ["Me (note): Wait — I'm taking the kids this Friday for Mia's recital. I'm picking them up at school at 3:30, recital is at 6."],
      },
      {
        id: "evt-recital",
        title: "Mia's recital",
        child: "Mia",
        start: "2026-06-19T18:00",
        end: "",
        parentResponsible: "Parent A",
        location: "",
        confidence: "high",
        sourceLines: ["Me (note): ... recital is at 6."],
      },
      {
        id: "evt-usual",
        title: "Usual handoff",
        child: "all",
        start: "2026-06-26",
        end: "",
        parentResponsible: "",
        location: "",
        confidence: "low",
        sourceLines: ["Dana (text, Wed): can you do the usual handoff next Friday? same as always."],
      },
    ],
    notes: "Friday 6/19 has two competing pickup plans; the 6/26 handoff has no stated time.",
  },
  expenses: {
    items: [
      {
        id: "exp-cleats",
        description: "Soccer cleats (Leo)",
        amount: 120,
        paidBy: "Parent A",
        splitType: "even",
        owedShares: [
          { person: "Parent A", share: 60 },
          { person: "Dana", share: 60 },
        ],
        date: "2026-06-19",
        confidence: "high",
        sourceLines: [
          "Forwarded email — Soccer Club: ... Leo's pair is $120.",
          "Me (note): I paid the $120 cleats ... Dana owes half of the cleats",
        ],
      },
      {
        id: "exp-costume",
        description: "Recital costume (Mia)",
        amount: 45,
        paidBy: "Parent A",
        splitType: "even",
        owedShares: [
          { person: "Parent A", share: 22.5 },
          { person: "Dana", share: 22.5 },
        ],
        date: "",
        confidence: "high",
        sourceLines: ["Me (note): ... and the $45 recital costume ... we agreed to split the costume 50/50."],
      },
    ],
    notes: "",
  },
  ledger: {
    net: [{ from: "Dana", to: "Parent A", amount: 82.5 }],
    totalsByPerson: [
      { person: "Dana", paid: 0, owed: 82.5 },
      { person: "Parent A", paid: 165, owed: 82.5 },
    ],
    grandTotal: 165,
  },
  message: {
    subject: "Next week — schedule + costs",
    body: "Hi Dana — honestly, you should stop agreeing to last-minute swaps; it is not good for the kids. Anyway, confirming next week: Tuesday pickup moves to Thursday, and Leo has soccer Wednesday at 5pm at Potrero field. On costs, you owe me $82.50 — half of Leo's $120 cleats ($60) and half of Mia's $45 recital costume ($22.50). Two quick things to confirm: we both have Friday pickup written down — can you confirm who's getting the kids from school? And what time is the usual handoff next Friday? Thanks.",
    tone: "neutral",
    coversItems: ["evt-thu", "evt-soccer", "exp-cleats", "exp-costume"],
    omittedDueToConflict: ["evt-fri-dana", "evt-fri-me", "evt-usual"],
  },
  conflicts: [
    {
      kind: "DOUBLE_BOOKING",
      severity: "block",
      summary: "Both parents are planning Friday pickup",
      detail: "Dana plans to get the kids Friday around 3:00, and you noted you're picking them up at 3:30 for Mia's recital. Confirm who has Friday.",
      relatedIds: ["evt-fri-dana", "evt-fri-me"],
      sourceLines: [
        "Dana (text, Mon): I'll grab both kids Friday after school, around 3.",
        "Me (note): Wait — I'm taking the kids this Friday for Mia's recital. I'm picking them up at school at 3:30, recital is at 6.",
      ],
      candidateReadings: [],
      origin: "model",
    },
    {
      kind: "AMBIGUOUS_TIME",
      severity: "warn",
      summary: "“Usual handoff next Friday” has no stated time",
      detail: "The 6/26 handoff says “same as always” but no time is in the messages. Confirm the exact time.",
      relatedIds: ["evt-usual"],
      sourceLines: ["Dana (text, Wed): can you do the usual handoff next Friday? same as always."],
      candidateReadings: ["3:00 PM (matching the regular Friday pickup)", "Confirm the exact time with Dana"],
      origin: "model",
    },
  ],
  meta: { degraded: [], usedSafeMode: true, timings: { extract: 0, synthesize: 0, total: 0 } },
} satisfies ProcessResult;

const CLEAN_INPUT = `Quick one with Dana about the weekend.

Dana (text): I'll take Leo and Mia Saturday, pick them up at 10am at your place, drop back Sunday 5pm.
Dana (text): Also I paid $30 for Mia's art class, can we split it?`;

const CLEAN_RESULT = {
  schedule: {
    events: [
      {
        id: "evt-sat",
        title: "Weekend with Dana (pickup)",
        child: "all",
        start: "2026-06-20T10:00",
        end: "",
        parentResponsible: "Dana",
        location: "Parent A's place",
        confidence: "high",
        sourceLines: ["Dana (text): I'll take Leo and Mia Saturday, pick them up at 10am at your place, drop back Sunday 5pm."],
      },
      {
        id: "evt-sun",
        title: "Weekend with Dana (drop-off)",
        child: "all",
        start: "2026-06-21T17:00",
        end: "",
        parentResponsible: "Parent A",
        location: "",
        confidence: "high",
        sourceLines: ["... drop back Sunday 5pm."],
      },
    ],
    notes: "",
  },
  expenses: {
    items: [
      {
        id: "exp-art",
        description: "Art class (Mia)",
        amount: 30,
        paidBy: "Dana",
        splitType: "even",
        owedShares: [
          { person: "Dana", share: 15 },
          { person: "Parent A", share: 15 },
        ],
        date: "",
        confidence: "high",
        sourceLines: ["Dana (text): Also I paid $30 for Mia's art class, can we split it?"],
      },
    ],
    notes: "",
  },
  ledger: {
    net: [{ from: "Parent A", to: "Dana", amount: 15 }],
    totalsByPerson: [
      { person: "Dana", paid: 30, owed: 15 },
      { person: "Parent A", paid: 0, owed: 15 },
    ],
    grandTotal: 30,
  },
  message: {
    subject: "This weekend",
    body: "Hi Dana — confirming you've got Leo and Mia this weekend: pickup Saturday 10am at my place, back Sunday 5pm. And yes, let's split Mia's $30 art class — I owe you $15. Thanks.",
    tone: "neutral",
    coversItems: ["evt-sat", "evt-sun", "exp-art"],
    omittedDueToConflict: [],
  },
  conflicts: [],
  meta: { degraded: [], usedSafeMode: true, timings: { extract: 0, synthesize: 0, total: 0 } },
} satisfies ProcessResult;

export const GOLDENS: Golden[] = [
  { id: "demo", label: "Demo week (conflict + costs)", input: DEMO_INPUT, result: DEMO_RESULT },
  { id: "clean", label: "Clean week (no conflicts)", input: CLEAN_INPUT, result: CLEAN_RESULT },
];

/** A fresh, unseen blob used to demo rerunnability live (no snapshot — runs on Opus 4.8). */
export const NEW_INPUT = `Figuring out the long weekend with Dana.

Dana (text): I'll keep Leo and Mia through Monday since it's a holiday. I'll drop them at school Tuesday 8am.
Dana (text): Camp deposit was $200, I paid it. Your half is $100.
Dana (text): Oh and the dentist moved Leo to next Thursday, I think 2pm? not 100% sure.`;

export { DEMO_INPUT, DEMO_RESULT, CLEAN_INPUT, CLEAN_RESULT };

function normalize(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Returns a fresh deep clone of the matching golden snapshot, or null if the blob isn't a golden. */
export function matchGolden(blob: string): ProcessResult | null {
  const n = normalize(blob);
  for (const g of GOLDENS) {
    if (normalize(g.input) === n) {
      const clone = structuredClone(g.result) as ProcessResult;
      clone.meta.usedSafeMode = true;
      return clone;
    }
  }
  return null;
}
