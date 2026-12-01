"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "crm-theme";

/**
 * Mengikuti preferensi sistem bila belum ada pilihan tersimpan.
 * Ikon memakai varian CSS `dark:` supaya tidak ada perbedaan markup saat
 * hydration (tema hanya diketahui di browser).
 */
export function ThemeToggle() {
  useEffect(() => {
    function applyTheme() {
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        stored = null;
      }
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const dark = stored === "dark" || (stored !== "light" && prefersDark);
      document.documentElement.classList.toggle("dark", dark);
    }

    applyTheme();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, []);

  function toggleTheme() {
    const dark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", dark);
    try {
      window.localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // Penyimpanan tidak tersedia: tema tetap berlaku untuk sesi ini.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Alihkan mode gelap"
      title="Alihkan mode gelap"
      className="no-print inline-flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface text-ink-2 transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
    >
      <Moon aria-hidden="true" className="block h-4 w-4 dark:hidden" />
      <Sun aria-hidden="true" className="hidden h-4 w-4 dark:block" />
    </button>
  );
}
