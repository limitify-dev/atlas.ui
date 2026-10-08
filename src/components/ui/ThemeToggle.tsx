"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

/**
 * Light/dark switch. The theme class (`dark`) is applied to <html> before
 * paint by the inline script in the root layout, so this only reads the
 * current value on mount and flips it on click — no provider needed.
 * Persisted to localStorage under "theme".
 *
 * Rendered inside the app header (AdminTopBar / StudioShell). Pass `className`
 * to restyle for a different placement.
 */
export default function ThemeToggle({ className }: { className?: string }) {
  // `undefined` until mounted — avoids rendering the wrong icon during
  // hydration, since the server can't know the client's stored theme.
  const [isDark, setIsDark] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    // This one-time post-hydration read is required because the server cannot
    // access the preference stored in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    root.classList.toggle("light", !next);
    root.classList.toggle("dark", next);
    root.style.colorScheme = next ? "dark" : "light";
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // localStorage unavailable (private mode / SSR) — theme still
      // applies for this session, it just won't persist.
    }
    setIsDark(next);
  }

  const label =
    isDark === undefined
      ? "Toggle theme"
      : isDark
        ? "Switch to light mode"
        : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={
        className ??
        "flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-[#1A1020]"
      }
    >
      {/* Before mount, render nothing to avoid a hydration flash. */}
      {isDark === undefined ? null : isDark ? (
        <Sun size={16} strokeWidth={2} />
      ) : (
        <Moon size={16} strokeWidth={2} />
      )}
    </button>
  );
}
