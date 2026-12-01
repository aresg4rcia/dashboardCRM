import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <div className="col-span-12 flex min-h-[60vh] items-center justify-center py-8">
      <Card className="w-full max-w-md text-center" interactive={false}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent">
          <FileQuestion aria-hidden="true" className="h-6 w-6" />
        </div>
        <p className="mt-4 text-xs font-semibold text-brand-accent tabular-nums">
          404
        </p>
        <h1 className="mt-1 text-[28px] leading-tight font-bold tracking-tight text-ink">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-2 text-xs text-ink-muted">
          Tautan yang Anda buka tidak tersedia atau sudah dipindahkan. Kembali ke
          Ringkasan Eksekutif untuk melihat data terbaru.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-control bg-brand-accent px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Kembali ke Ringkasan</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
