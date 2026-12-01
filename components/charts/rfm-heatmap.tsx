import { Card } from "@/components/ui/card";
import type { RfmMatrixCell, RfmSegmentSummaryRow } from "@/lib/data/charts";
import { formatPercent } from "@/lib/format";

export interface RfmHeatmapProps {
  matrix: RfmMatrixCell[];
  segments: RfmSegmentSummaryRow[];
}

const R_SCORES = [5, 4, 3, 2, 1] as const;
const F_SCORES = [1, 2, 3, 4, 5] as const;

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
      <Card className="flex h-full flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">Segmentasi RFM</p>
          <h2 className="mt-1 text-base font-semibold text-ink">{conclusion}</h2>
        </div>
        <p className="py-12 text-center text-sm text-ink-muted">
          Data pelanggan pada filter ini belum tersedia.
        </p>
      </Card>
    );
  }

  return (
    <Card className="flex h-full flex-col justify-between gap-4">
      <div>
        <p className="text-xs font-medium text-ink-muted">
          Segmentasi RFM (Recency &times; Frequency)
        </p>
        <h2 className="mt-1 text-base font-semibold text-ink">{conclusion}</h2>
      </div>

      {/* Heatmap 5x5 */}
      <div role="img" aria-label={conclusion} className="space-y-2">
        <div className="flex items-stretch gap-2">
          {/* Label sumbu Y */}
          <div className="flex flex-col justify-between py-1 text-[11px] font-medium text-ink-muted">
            <span className="leading-none">R5</span>
            <span className="leading-none">R3</span>
            <span className="leading-none">R1</span>
          </div>

          <div className="grid flex-1 grid-cols-5 gap-1.5">
            {R_SCORES.flatMap((r) =>
              F_SCORES.map((f) => {
                const count = cellMap.get(`${r}-${f}`) ?? 0;
                const ratio = maxCount > 0 ? count / maxCount : 0;
                const intensityPct = Math.round(8 + ratio * 84);
                const isDark = ratio >= 0.55;

                return (
                  <div
                    key={`${r}-${f}`}
                    title={`Recency ${r}, Frequency ${f}: ${count.toLocaleString("id-ID")} pelanggan`}
                    style={{
                      backgroundColor:
                        count === 0
                          ? "var(--surface-muted)"
                          : `color-mix(in srgb, var(--brand-accent) ${intensityPct}%, var(--surface))`,
                    }}
                    className={`flex h-11 items-center justify-center rounded-control border border-border text-xs font-semibold tabular-nums ${
                      isDark ? "text-surface" : "text-ink"
                    }`}
                  >
                    {count.toLocaleString("id-ID")}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Label sumbu X */}
        <div className="flex items-center gap-2">
          <span className="w-4" aria-hidden="true" />
          <div className="grid flex-1 grid-cols-5 text-center text-[11px] font-medium text-ink-muted">
            {F_SCORES.map((f) => (
              <span key={f}>F{f}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Ringkasan jumlah per segmen */}
      <div className="border-t border-border pt-3">
        <p className="mb-2 text-xs font-medium text-ink-muted">
          Ringkasan per Segmen
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {segments.map((seg) => {
            const isRisk =
              seg.rfm_segment === "At Risk" ||
              seg.rfm_segment === "Hibernating";
            return (
              <div
                key={seg.rfm_segment}
                className="flex items-center justify-between rounded-control border border-border bg-surface-muted/50 px-2.5 py-1.5 text-xs"
              >
                <span
                  className={
                    isRisk ? "font-medium text-status-danger" : "font-medium text-ink"
                  }
                >
                  {seg.rfm_segment}
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  {seg.customer_count.toLocaleString("id-ID")}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
