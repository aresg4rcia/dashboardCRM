"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      aria-label="Ekspor ringkasan ke cetak"
      className="no-print inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent"
    >
      <Printer aria-hidden="true" className="h-3.5 w-3.5 text-brand-accent" />
      <span className="hidden sm:inline">Ekspor</span>
    </button>
  );
}
