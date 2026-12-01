"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ChartTooltipCard } from "@/components/charts/chart-tooltip";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";
import type { TierRetentionPoint } from "@/lib/data/charts";
import { formatPercent } from "@/lib/format";

export interface CustomerRetentionCardProps {
  data: TierRetentionPoint[];
  retentionRate?: number;
}

function formatMonthShort(isoMonth: string): string {
  const [y, m] = isoMonth.split("-").map(Number);
  if (!y || !m) return isoMonth;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("id-ID", { month: "short" });
}

export function CustomerRetentionCard({
  data,
  retentionRate,
}: CustomerRetentionCardProps) {
  const reducedMotion = usePrefersReducedMotion();
  const chartData = data.map((d) => ({
    ...d,
    monthLabel: formatMonthShort(d.month),
  }));

  const hasData = chartData.some(
    (d) => d.Reguler > 0 || d.Silver > 0 || d.Gold > 0
  );

  // Hitung perubahan bulan terakhir vs sebelumnya untuk chip
  const last = chartData[chartData.length - 1];
  const prev = chartData.length >= 2 ? chartData[chartData.length - 2] : null;
  const lastSum = last ? last.Reguler + last.Silver + last.Gold : 0;
  const prevSum = prev ? prev.Reguler + prev.Silver + prev.Gold : 0;
  const pctChange =
    prevSum > 0 ? ((lastSum - prevSum) / prevSum) * 100 : 0;
  const isUp = pctChange >= 0;

  return (
    <Card
      className="flex h-full flex-col justify-between gap-3"
      title="Retensi pelanggan"
      infoText="Jumlah pelanggan aktif per bulan berdasarkan tier (Reguler, Silver, Gold)."
      showMoreAction
    >
      {!hasData ? (
        <EmptyState
          title="Belum ada data retensi per tier"
          hint="Ubah filter periode atau wilayah untuk melihat distribusi pelanggan aktif."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <p className="text-[28px] leading-tight font-semibold tracking-tight text-ink tabular-nums">
                {retentionRate !== undefined
                  ? formatPercent(retentionRate)
                  : lastSum.toLocaleString("id-ID")}
              </p>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                  isUp ? "text-status-healthy" : "text-status-danger"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    isUp ? "bg-status-healthy" : "bg-status-danger"
                  }`}
                />
                {pctChange >= 0 ? "+" : ""}
                {pctChange.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%
                vs bln lalu
              </span>
            </div>

            {/* Legenda kotak kecil */}
            <div className="flex items-center gap-3 text-[11px] text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[2px] bg-ink"
                />
                Reguler
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[2px] bg-ink-2"
                />
                Silver
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[2px] bg-accent-200"
                />
                Gold
              </span>
            </div>
          </div>

          <div
            role="img"
            aria-label="Retensi pelanggan aktif per tier dalam 6 bulan terakhir"
            className="h-44 w-full"
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="var(--grid-line)" />
                <XAxis
                  dataKey="monthLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--ink-3)", fontSize: 11 }}
                />
                <YAxis
                  width={38}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--ink-3)", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-muted)", opacity: 0.45 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0]?.payload as
                      | (TierRetentionPoint & { monthLabel: string })
                      | undefined;
                    if (!pt) return null;
                    return (
                      <ChartTooltipCard
                        title={`Bulan ${pt.monthLabel}`}
                        rows={[
                          {
                            label: "Reguler",
                            value: pt.Reguler.toLocaleString("id-ID"),
                          },
                          {
                            label: "Silver",
                            value: pt.Silver.toLocaleString("id-ID"),
                          },
                          {
                            label: "Gold",
                            value: pt.Gold.toLocaleString("id-ID"),
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="Reguler"
                  fill="var(--ink)"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!reducedMotion}
                  animationDuration={600}
                />
                <Bar
                  dataKey="Silver"
                  fill="var(--ink-2)"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!reducedMotion}
                  animationDuration={600}
                />
                <Bar
                  dataKey="Gold"
                  fill="var(--accent-200)"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!reducedMotion}
                  animationDuration={600}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}
