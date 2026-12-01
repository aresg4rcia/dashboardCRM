import { Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { CohortRetentionRow } from "@/lib/data/charts";
import { formatPercent } from "@/lib/format";

export interface CohortRetentionHeatmapProps {
  data: CohortRetentionRow[];
}

const OFFSETS = [0, 1, 2, 3, 4, 5] as const;

function formatCohortLabel(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  if (!y || !m) return isoDate;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
}

function buildCohortConclusion(data: CohortRetentionRow[]): {
  title: string;
  avgB1: number;
} {
  const b1Rows = data.filter((r) => r.month_offset === 1 && r.cohort_size > 0);
  if (b1Rows.length === 0) {
    return { title: "Belum ada data retensi cohort", avgB1: 0 };
  }
  const avgB1 =
    b1Rows.reduce((acc, r) => acc + r.retention_rate, 0) / b1Rows.length;
  return {
    title: `Rata-rata retensi bulan ke-1 mencapai ${formatPercent(avgB1)}`,
    avgB1,
  };
}

export function CohortRetentionHeatmap({ data }: CohortRetentionHeatmapProps) {
  const cohorts = Array.from(new Set(data.map((r) => r.cohort_month))).sort();
  const cellMap = new Map<string, CohortRetentionRow>();
  for (const row of data) {
    cellMap.set(`${row.cohort_month}-${row.month_offset}`, row);
  }

  const { title, avgB1 } = buildCohortConclusion(data);

  if (cohorts.length === 0) {
    return (
      <Card className="flex h-full flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
            >
              <Users className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-muted">Retensi Cohort</p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">{title}</h2>
        </div>
        <EmptyState
          title="Data cohort akuisisi belum tersedia"
          hint="Reset filter wilayah atau segmen untuk melihat retensi cohort bulanan."
        />
      </Card>
    );
  }

  return (
    <Card className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
            >
              <Users className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-muted">
              Retensi Cohort (6 Bulan Terakhir)
            </p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">{title}</h2>
        </div>
        <span className="shrink-0 rounded-control border border-border bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink tabular-nums">
          B1: {formatPercent(avgB1)}
        </span>
      </div>

      <div
        role="img"
        aria-label={title}
        className="overflow-x-auto"
      >
        <table className="w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr className="text-ink-muted">
              <th className="py-1 text-left font-medium">Cohort</th>
              {OFFSETS.map((off) => (
                <th key={off} className="py-1 text-center font-medium">
                  B{off}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cohorts.map((cohortMonth) => {
              const size = cellMap.get(`${cohortMonth}-0`)?.cohort_size ?? 0;
              return (
                <tr key={cohortMonth}>
                  <td className="whitespace-nowrap pr-2 py-1 font-medium text-ink">
                    <span>{formatCohortLabel(cohortMonth)}</span>
                    <span className="ml-1 text-[10px] text-ink-muted tabular-nums">
                      ({size})
                    </span>
                  </td>
                  {OFFSETS.map((off) => {
                    const cell = cellMap.get(`${cohortMonth}-${off}`);
                    if (!cell || Number(cell.cohort_size) <= 0) {
                      return (
                        <td
                          key={off}
                          className="h-8 rounded-[8px] bg-surface-muted/40 text-center text-[11px] text-ink-3"
                        >
                          &ndash;
                        </td>
                      );
                    }
                    const pct = Math.min(100, Math.max(0, cell.retention_rate));
                    const intensityPct = Math.round(8 + (pct / 100) * 82);
                    const bg =
                      pct === 0
                        ? "var(--surface-muted)"
                        : `color-mix(in srgb, var(--ink) ${intensityPct}%, var(--surface))`;
                    const isLightBg = intensityPct >= 55;

                    return (
                      <td
                        key={off}
                        title={`${formatCohortLabel(cohortMonth)} bulan ke-${off}: ${cell.retained_customers}/${cell.cohort_size} (${formatPercent(cell.retention_rate)})`}
                        style={{ backgroundColor: bg }}
                        className={`h-8 rounded-[8px] border border-border/50 text-center text-[11px] font-semibold tabular-nums ${
                          isLightBg ? "text-canvas" : "text-ink"
                        }`}
                      >
                        {Math.round(pct)}%
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="border-t border-border pt-3 text-xs text-ink-muted">
        B0 = bulan akuisisi; angka dalam tanda kurung menunjukkan ukuran cohort.
      </p>
    </Card>
  );
}
