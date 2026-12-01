import { Grid3x3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { RfmMatrixCell, RfmSegmentSummaryRow } from "@/lib/data/charts";
import { formatPercent } from "@/lib/format";

export interface RfmHeatmapProps {
  matrix: RfmMatrixCell[];
  segments: RfmSegmentSummaryRow[];
}

const R_SCORES = [5, 4, 3, 2, 1] as const;
const F_SCORES = [1, 2, 3, 4, 5] as const;

const TINT_SCALE = [15, 38, 62, 88].map(
  (pct) => `color-mix(in srgb, var(--ink) ${pct}%, var(--surface))`
);

function getCellStyle(count: number, maxCount: number): { bg: string; lightBg: boolean } {
  if (count <= 0 || maxCount <= 0) {
    return { bg: "var(--surface-muted)", lightBg: false };
  }
  const ratio = count / maxCount;
  const intensityPct = Math.round(8 + ratio * 82); // 8% sampai 90%
  return {
    bg: `color-mix(in srgb, var(--ink) ${intensityPct}%, var(--surface))`,
    lightBg: intensityPct >= 55,
  };
}

function buildRfmConclusion(segments: RfmSegmentSummaryRow[]): string {
  const total = segments.reduce((acc, s) => acc + s.customer_count, 0);
  if (total === 0) {
    return "Belum ada data segmentasi pelanggan RFM";
  }
  const atRisk = segments
    .filter((s) => s.rfm_segment === "At Risk" || s.rfm_segment === "Hibernating")
    .reduce((acc, s) => acc + s.customer_count, 0);
  const champions =
    segments.find((s) => s.rfm_segment === "Champions")?.customer_count ?? 0;

  const atRiskPct = (atRisk / total) * 100;
  return `${atRisk.toLocaleString("id-ID")} pelanggan (${formatPercent(atRiskPct)}) berisiko, ${champions.toLocaleString("id-ID")} Champions`;
}

export function RfmHeatmap({ matrix, segments }: RfmHeatmapProps) {
  const cellMap = new Map<string, number>();
  let maxCount = 0;
  for (const cell of matrix) {
    cellMap.set(`${cell.r_score}-${cell.f_score}`, cell.customer_count);
    if (cell.customer_count > maxCount) {
      maxCount = cell.customer_count;
    }
  }

  const conclusion = buildRfmConclusion(segments);
  const totalCustomers = segments.reduce((acc, s) => acc + s.customer_count, 0);

  if (matrix.length === 0 || totalCustomers === 0) {
    return (
      <Card className="flex h-full flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-50 text-brand-accent"
            >
              <Grid3x3 className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-2">Segmentasi RFM</p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">{conclusion}</h2>
        </div>
        <EmptyState
          title="Belum ada pelanggan pada filter ini"
          hint="Reset filter wilayah, segmen, atau kanal untuk melihat matriks RFM."
        />
      </Card>
    );
  }

  return (
    <Card className="flex h-full flex-col justify-between gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-50 text-brand-accent"
            >
              <Grid3x3 className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-2">
              Segmentasi Pelanggan (Kebaruan vs Frekuensi Beli)
            </p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">{conclusion}</h2>
        </div>

        {/* Legenda gradasi 4 tint aksen */}
        <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
          <span>Sedikit</span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {TINT_SCALE.map((tint, i) => (
              <span
                key={i}
                className="h-3 w-3 rounded-[4px] border border-border/60"
                style={{ backgroundColor: tint }}
              />
            ))}
          </div>
          <span>Banyak</span>
        </div>
      </div>

      {/* Heatmap 5x5 dengan sel membulat & label sumbu bermakna */}
      <div role="img" aria-label={conclusion} className="space-y-1.5">
        <div className="flex items-stretch gap-2.5">
          {/* Label sumbu Y bermakna (bukan R1/R5) */}
          <div className="flex w-20 shrink-0 flex-col justify-between py-1 text-right text-[11px] font-medium text-ink-3">
            <span className="leading-tight">Baru beli</span>
            <span className="leading-tight">Lama tidak beli</span>
          </div>

          <div className="grid flex-1 grid-cols-5 gap-1.5">
            {R_SCORES.flatMap((r) =>
              F_SCORES.map((f) => {
                const count = cellMap.get(`${r}-${f}`) ?? 0;
                const { bg, lightBg } = getCellStyle(count, maxCount);

                return (
                  <div
                    key={`${r}-${f}`}
                    title={`Kebaruan ${r}/5, Frekuensi ${f}/5: ${count.toLocaleString("id-ID")} pelanggan`}
                    style={{ backgroundColor: bg }}
                    className={`flex h-10 items-center justify-center rounded-[8px] border border-border/50 text-xs font-semibold tabular-nums ${
                      lightBg ? "text-canvas" : "text-ink"
                    }`}
                  >
                    {count.toLocaleString("id-ID")}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Label sumbu X bermakna */}
        <div className="flex items-center justify-between pl-[90px] text-[11px] font-medium text-ink-3">
          <span>Jarang beli</span>
          <span>Sering beli</span>
        </div>
      </div>

      {/* Ringkasan segmen sebagai chip pil berisi jumlah */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
        {segments.map((seg) => (
          <span
            key={seg.rfm_segment}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted/70 px-2.5 py-1 text-xs"
          >
            <span className="font-medium text-ink-2">{seg.rfm_segment}</span>
            <span className="font-semibold text-ink tabular-nums">
              {seg.customer_count.toLocaleString("id-ID")}
            </span>
          </span>
        ))}
      </div>
    </Card>
  );
}
