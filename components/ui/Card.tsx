import type { ReactNode } from "react";

export function Card({
  title,
  icon,
  action,
  children,
}: {
  title: string;
  icon?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl glass-crystal">
      <header className="flex items-center justify-between gap-3 border-b border-white/50 px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-ink">
          {icon ? <span aria-hidden>{icon}</span> : null}
          {title}
        </h2>
        {action}
      </header>
      <div className="flex-1 px-5 py-4">{children}</div>
    </section>
  );
}
