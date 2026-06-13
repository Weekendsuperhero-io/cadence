"use client";

import { useEffect, useState } from "react";

/**
 * Small sun/moon toggle that flips `.dark` on <html> and persists the choice.
 * The no-flash script in app/layout.tsx applies the saved/system theme before paint;
 * this component just keeps the icon in sync and lets the user switch.
 */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage blocked — toggle still works for this session */
    }
    setDark(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full glass-crystal-soft text-sm"
    >
      {dark ? "☀️" : "🌙"}
    </button>
  );
}
