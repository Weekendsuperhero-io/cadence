/** Collapsible "this traces to these exact source lines" — the spine of "nothing is invented." */
export function SourceTrace({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <details className="mt-1.5 text-xs text-muted">
      <summary className="cursor-pointer select-none hover:text-ink">
        source ({lines.length})
      </summary>
      <ul className="mt-1 space-y-1 border-l-2 border-line pl-3">
        {lines.map((l, i) => (
          <li key={i} className="italic leading-snug">
            &ldquo;{l}&rdquo;
          </li>
        ))}
      </ul>
    </details>
  );
}
