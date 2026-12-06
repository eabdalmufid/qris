import { useState, useEffect } from "react";

// Default to calm light mode so everyday and senior users get soft paper readability first.
export function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem("qris_theme") === "dark";
    } catch {
      return false;
    }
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
