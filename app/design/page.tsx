import { notFound } from "next/navigation";
import { Download, SlidersHorizontal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatusBadge } from "@/components/ui/status-badge";

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <>
      {/* Header halaman contoh */}
      <div className="col-span-12 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Sistem Desain &amp; Komponen
            </h1>
            <StatusBadge status="neutral" label="Hanya Development (Contoh)" />
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Terakhir diperbarui: 30 Nov 2026 (contoh)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
          >
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
            <span>Filter (contoh)</span>
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-control bg-brand-accent px-3.5 py-2 text-sm font-medium text-surface transition-colors hover:bg-brand-accent-hover"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            <span>Ekspor (contoh)</span>
          </button>
        </div>
      </div>

      {/* Token Warna */}
      <section className="col-span-12">
        <Card>
          <SectionHeading
            title="Token Warna &amp; Makna (Contoh)"
            description="Satu warna satu makna: ungu merek terpisah dari lima warna status."
          />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            <div className="rounded-control border border-border p-3">
              <div className="h-8 w-full rounded-control border border-border bg-canvas" />
              <p className="mt-2 text-xs font-semibold text-ink">Canvas</p>
              <p className="text-xs text-ink-muted">Latar utama</p>
            </div>
            <div className="rounded-control border border-border p-3">
              <div className="h-8 w-full rounded-control border border-border bg-surface" />
              <p className="mt-2 text-xs font-semibold text-ink">Surface</p>
              <p className="text-xs text-ink-muted">Permukaan kartu</p>
            </div>
            <div className="rounded-control border border-border p-3">
              <div className="h-8 w-full rounded-control bg-brand-accent" />
              <p className="mt-2 text-xs font-semibold text-ink">
                Brand Accent
              </p>
              <p className="text-xs text-ink-muted">Aksi utama</p>
            </div>
            <div className="rounded-control border border-border p-3">
              <div className="h-8 w-full rounded-control bg-brand-black" />
              <p className="mt-2 text-xs font-semibold text-ink">Brand Black</p>
              <p className="text-xs text-ink-muted">Teks &amp; seri</p>
            </div>
            <div className="rounded-control border border-border p-3">
              <div className="h-8 w-full rounded-control bg-status-healthy" />
              <p className="mt-2 text-xs font-semibold text-ink">Sehat</p>
              <p className="text-xs text-ink-muted">Status positif</p>
            </div>
            <div className="rounded-control border border-border p-3">
              <div className="h-8 w-full rounded-control bg-status-danger" />
              <p className="mt-2 text-xs font-semibold text-ink">Bahaya</p>
              <p className="text-xs text-ink-muted">Status risiko</p>
            </div>
          </div>
        </Card>
      </section>

      {/* KpiCard 4 Kolom */}
      <section className="col-span-12 space-y-4">
        <SectionHeading
          title="Kartu KPI Empat Kolom (Contoh)"
          description="Menampilkan label, angka tabular, chip delta, slot sparkline, dan tautan detail."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Pendapatan Berulang (Contoh)"
            value="Rp124,5 jt"
            deltaValue="+12,4%"
            deltaDirection="up"
            deltaPeriodLabel="vs periode lalu"
            status="healthy"
            detailHref="/design"
            detailLabel="Lihat detail"
            sparkline={
              <div
                aria-label="Slot sparkline contoh"
                className="flex h-10 w-16 items-center justify-center rounded-control border border-dashed border-border bg-canvas text-[10px] font-medium text-ink-muted"
              >
                Contoh
              </div>
            }
          />
          <KpiCard
            label="Tingkat Churn (Contoh)"
            value="4,8%"
            deltaValue="+1,2%"
            deltaDirection="up"
            deltaPeriodLabel="vs periode lalu"
            status="danger"
            detailHref="/design"
            detailLabel="Lihat detail"
          />
          <KpiCard
            label="Waktu Respons SLA (Contoh)"
            value="2,4 jam"
            deltaValue="+0,3 jam"
            deltaDirection="up"
            deltaPeriodLabel="vs periode lalu"
            status="warning"
            detailHref="/design"
            detailLabel="Lihat detail"
          />
          <KpiCard
            label="Peluang Ekspansi (Contoh)"
            value="38 akun"
            deltaValue="+8,0%"
            deltaDirection="up"
            deltaPeriodLabel="vs periode lalu"
            status="opportunity"
            detailHref="/design"
            detailLabel="Lihat detail"
          />
        </div>
      </section>

      {/* StatusBadge & Card */}
      <section className="col-span-12 grid grid-cols-12 gap-4 lg:gap-6">
        <Card className="col-span-12 lg:col-span-6">
          <SectionHeading
            title="StatusBadge (Contoh)"
            description="Setiap status selalu disertai ikon dan label teks."
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <StatusBadge status="healthy" label="Sehat (contoh)" />
            <StatusBadge status="warning" label="Perhatian (contoh)" />
            <StatusBadge status="danger" label="Bahaya (contoh)" />
            <StatusBadge status="opportunity" label="Peluang (contoh)" />
            <StatusBadge status="neutral" label="Pembanding (contoh)" />
          </div>
        </Card>

        <Card className="col-span-12 lg:col-span-6">
          <SectionHeading
            title="SectionHeading &amp; Card (Contoh)"
            description="Permukaan putih, border 1px, radius 12px, elevasi satu tingkat."
            action={
              <span className="rounded-control border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
                Slot aksi (contoh)
              </span>
            }
          />
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            Contoh isi kartu menggunakan tipografi Plus Jakarta Sans dengan
            angka tabular:{" "}
            <span className="font-semibold text-ink tabular-nums">
              Rp1.250.000
            </span>{" "}
            pada{" "}
            <span className="font-semibold text-ink tabular-nums">
              30 Nov 2026
            </span>
            .
          </p>
        </Card>
      </section>
    </>
  );
}
