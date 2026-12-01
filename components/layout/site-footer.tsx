"use client";

import { useState } from "react";
import { Info, X } from "lucide-react";

export function SiteFooter() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <footer className="border-t border-border bg-surface px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
            <span className="font-semibold text-ink">Arti warna status:</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-status-danger"
              />
              Merah = perlu tindakan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-status-warning"
              />
              Oranye = perhatian
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-status-healthy"
              />
              Hijau = sehat
            </span>
          </div>
          <button
            type="button"
            data-tour="about"
            onClick={() => setOpen(true)}
            className="no-print inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-xs font-semibold text-brand-accent transition-colors hover:bg-brand-accent-soft"
          >
            <Info aria-hidden="true" className="h-3.5 w-3.5" />
            Tentang data
          </button>
        </div>
      </footer>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tentang data dashboard"
          className="fixed inset-0 z-[65] flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-md rounded-card border border-border bg-surface p-5 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">Tentang data</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup penjelasan"
                className="rounded-control p-1 text-ink-muted transition-colors hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-xs leading-relaxed text-ink">
              <p>
                Angka pada dashboard ini berasal dari data contoh aktivitas CRM:
                pelanggan, transaksi, lead, respons kepuasan, dan tugas
                tindak lanjut.
              </p>
              <p>
                Semua nilai mengikuti periode dan filter yang sedang dipilih.
                Arti setiap metrik mengikuti kamus metrik proyek agar angka di
                halaman yang berbeda tetap konsisten.
              </p>
              <p className="text-ink-muted">
                Warna status selalu disertai ikon atau teks: merah perlu
                tindakan, oranye perlu perhatian, hijau berarti sehat.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
