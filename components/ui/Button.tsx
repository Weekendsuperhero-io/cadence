import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed";
  const variants: Record<Variant, string> = {
    primary: "bg-accent text-white dark:text-[#06241f] hover:opacity-90 shadow-sm glow-hover active:scale-[0.98]",
    ghost: "glass-crystal text-ink active:scale-[0.98]",
  };
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
