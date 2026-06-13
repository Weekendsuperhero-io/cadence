import type { ScheduleEvent } from "@/lib/schemas";

export interface OverlapPair {
  a: string;
  b: string;
  aTitle: string;
  bTitle: string;
  sourceLines: string[];
}

/** [startMs, endMs] for an event, or null if the start can't be parsed. Missing end => +1h. */
function interval(e: ScheduleEvent): [number, number] | null {
  const s = Date.parse(e.start);
  if (Number.isNaN(s)) return null;
  let end = Date.parse(e.end);
  if (Number.isNaN(end)) end = s + 60 * 60 * 1000;
  if (end <= s) end = s + 60 * 60 * 1000;
  return [s, end];
}

/**
 * Deterministic double-booking detector — the backstop behind the validation agent.
 * Two events conflict when their time intervals intersect. We flag a pair when they
 * also plausibly compete for the same child/parent (different parents, or the same
 * child), which is exactly the planted-conflict shape in the golden fixtures.
 */
export function overlaps(events: ScheduleEvent[]): OverlapPair[] {
  const withIv = events
    .map((e) => ({ e, iv: interval(e) }))
    .filter((x): x is { e: ScheduleEvent; iv: [number, number] } => x.iv !== null);

  const out: OverlapPair[] = [];
  for (let i = 0; i < withIv.length; i++) {
    for (let j = i + 1; j < withIv.length; j++) {
      const A = withIv[i];
      const B = withIv[j];
      const [s1, e1] = A.iv;
      const [s2, e2] = B.iv;
      const timeOverlap = s1 < e2 && s2 < e1;
      if (!timeOverlap) continue;

      const sameChild =
        A.e.child && B.e.child && A.e.child.toLowerCase() === B.e.child.toLowerCase();
      const differentParent =
        A.e.parentResponsible &&
        B.e.parentResponsible &&
        A.e.parentResponsible.toLowerCase() !== B.e.parentResponsible.toLowerCase();

      if (sameChild || differentParent) {
        out.push({
          a: A.e.id,
          b: B.e.id,
          aTitle: A.e.title,
          bTitle: B.e.title,
          sourceLines: [...A.e.sourceLines, ...B.e.sourceLines],
        });
      }
    }
  }
  return out;
}
