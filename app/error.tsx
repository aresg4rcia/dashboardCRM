"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="col-span-12 flex min-h-[60vh] items-center justify-center py-8">
      <Card
        className="w-full max-w-md border-status-danger-border text-center"
        interactive={false}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-danger-bg text-status-danger">
          <AlertCircle aria-hidden="true" className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-[28px] leading-tight font-bold tracking-tight text-ink">
          Terjadi gangguan sistem
        </h1>
        <p className="mt-2 text-xs text-ink-muted">
          {error.message ||
            "Halaman gagal dimuat karena kendala koneksi atau data. Silakan muat ulang atau kembali ke Ringkasan."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-control bg-brand-accent px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            <span>Muat Ulang Halaman</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Kembali ke Ringkasan</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
