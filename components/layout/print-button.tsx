"use client";

import { Download } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      aria-label="Ekspor ringkasan"
      className="no-print inline-flex h-8 items-center gap-1.5 rounded-control bg-ink px-3 text-xs font-medium text-canvas transition-colors hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
    >
      <Download aria-hidden="true" className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Ekspor</span>
    </button>
  );
}
