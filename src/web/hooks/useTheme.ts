import { useState, useEffect } from "react";

export function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem("qris_theme");
      if (saved === "dark" || saved === "light") return saved === "dark";
    } catch {
      // Ignore storage access errors and fall back to media preference.
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    try {
      localStorage.setItem("qris_theme", dark ? "dark" : "light");
    } catch {
      // Ignore storage write errors.
    }
  }, [dark]);

  return { dark, toggle: () => setDark((prev) => !prev) };
}

