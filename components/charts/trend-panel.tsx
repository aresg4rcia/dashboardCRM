"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";
import type { MonthlyTrendPoint } from "@/lib/data/charts";
import {
  formatPercent,
  formatRupiahCompact,
  formatSignedPercent,
} from "@/lib/format";
import { KPI_THRESHOLDS } from "@/lib/thresholds";

export interface TrendPanelProps {
  data: MonthlyTrendPoint[];
}

interface ChartPoint extends MonthlyTrendPoint {
  monthLabel: string;
}

function formatMonthShort(isoMonth: string): string {
  const [y, m] = isoMonth.split("-").map(Number);
  if (!y || !m) return isoMonth;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
}

export function TrendPanel({ data }: TrendPanelProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeMonth, setActiveMonth] = useState<string | null>(null);

  const chartData: ChartPoint[] = data.map((d) => ({
    ...d,
    monthLabel: formatMonthShort(d.month),
  }));

  if (chartData.length === 0) {
    return (
      <Card
        title="Pendapatan dari waktu ke waktu"
        infoText="Total pendapatan bulanan dan tren tingkat churn (bulan berjalan yang belum penuh tidak ditampilkan)."
      >
        <EmptyState
          title="Belum ada data tren pada periode ini"
          hint="Perluas rentang tanggal atau ubah filter wilayah dan kanal di atas."
        />
      </Card>
    );
  }

  const totalRevenue = chartData.reduce((acc, d) => acc + d.revenue, 0);
  const last = chartData[chartData.length - 1];
  const prev = chartData.length >= 2 ? chartData[chartData.length - 2] : null;
  const momPct =
    prev && prev.revenue > 0
      ? ((last.revenue - prev.revenue) / prev.revenue) * 100
      : 0;
  const isPositive = momPct >= 0;
  const highlightedLabel = activeMonth ?? last.monthLabel;

  return (
    <Card
      className="flex flex-col gap-3"
      title="Pendapatan dari waktu ke waktu"
      infoText="Total pendapatan bulanan dan tren tingkat churn (bulan berjalan yang belum penuh tidak ditampilkan)."
      action={
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
            isPositive ? "text-status-healthy" : "text-status-danger"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isPositive ? "bg-status-healthy" : "bg-status-danger"
            }`}
          />
          {formatSignedPercent(momPct)} vs bulan lalu
        </span>
      }
    >
      <p className="-mt-2 text-[28px] leading-tight font-semibold tracking-tight text-ink tabular-nums">
        {formatRupiahCompact(totalRevenue)}
      </p>

      <div
        role="img"
        aria-label={`Pendapatan dari waktu ke waktu total ${formatRupiahCompact(totalRevenue)}, ${formatSignedPercent(momPct)} dibanding bulan lalu`}
        className="flex flex-col gap-3"
      >
        {/* AreaChart Utama: Pendapatan */}
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={chartData}
              syncId="exec-monthly-trend"
              margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
              onMouseMove={(state) => {
                if (state?.activeLabel) {
                  setActiveMonth(String(state.activeLabel));
                }
              }}
              onMouseLeave={() => setActiveMonth(null)}
            >
              <defs>
                <linearGradient id="monoAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--ink)" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="var(--ink)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--grid-line)" />
              <XAxis
                dataKey="monthLabel"
                axisLine={false}
                tickLine={false}
                interval={0}
                height={28}
                tick={(tickProps) => {
                  const { x, y, payload } = tickProps as {
                    x: number;
                    y: number;
                    payload: { value: string };
                  };
                  const label = String(payload?.value ?? "");
                  const isActive = label === highlightedLabel;
                  if (isActive) {
                    return (
                      <g transform={`translate(${x},${y + 4})`}>
                        <rect
                          x={-26}
                          y={0}
                          width={52}
                          height={20}
                          rx={10}
                          fill="var(--ink)"
                        />
                        <text
                          x={0}
                          y={13.5}
                          textAnchor="middle"
                          fill="var(--canvas)"
                          fontSize={11}
                          fontWeight={600}
                        >
                          {label}
                        </text>
                      </g>
                    );
                  }
                  return (
                    <text
                      x={x}
                      y={y + 16}
                      textAnchor="middle"
                      fill="var(--ink-3)"
                      fontSize={11}
                    >
                      {label}
                    </text>
                  );
                }}
              />
              <YAxis
                width={84}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--ink-3)", fontSize: 11 }}
                tickFormatter={(v: number) => formatRupiahCompact(v)}
              />
              <Tooltip
                cursor={{ stroke: "var(--ink-2)", strokeWidth: 1 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0]?.payload as ChartPoint | undefined;
                  if (!pt) return null;
                  return (
                    <div className="rounded-control border border-border bg-surface-muted px-3 py-2 text-xs text-ink">
                      <p className="text-[11px] text-ink-3">{pt.monthLabel}</p>
                      <div className="mt-1 flex items-center gap-2 tabular-nums">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-ink"
                        />
                        <span className="text-ink-2">Pendapatan</span>
                        <span className="font-semibold text-ink">
                          {formatRupiahCompact(pt.revenue)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="var(--ink-2)"
                strokeWidth={1.5}
                fill="url(#monoAreaGradient)"
                isAnimationActive={!reducedMotion}
                animationDuration={600}
                dot={false}
                activeDot={{
                  r: 4.5,
                  fill: "var(--ink)",
                  stroke: "var(--surface)",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Panel Churn Terpisah di Bawah (tanpa dual axis) */}
        <div className="border-t border-border pt-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-ink-2">Tingkat Churn Bulanan</span>
            <span className="text-[11px] text-ink-3 tabular-nums">
              Ambang bahaya: {KPI_THRESHOLDS.churnRate.warningMax}%
            </span>
          </div>
          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={chartData}
                syncId="exec-monthly-trend"
                margin={{ top: 8, right: 16, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="churnAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--ink-2)" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="var(--ink-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--grid-line)" />
                <XAxis
                  dataKey="monthLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--ink-3)", fontSize: 11 }}
                />
                <YAxis
                  width={84}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--ink-3)", fontSize: 11 }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  cursor={{ stroke: "var(--ink-2)", strokeWidth: 1 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0]?.payload as ChartPoint | undefined;
                    if (!pt) return null;
                    return (
                      <div className="rounded-control border border-border bg-surface-muted px-3 py-2 text-xs text-ink">
                        <p className="text-[11px] text-ink-3">{pt.monthLabel}</p>
                        <div className="mt-1 flex items-center gap-2 tabular-nums">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full bg-ink-2"
                          />
                          <span className="text-ink-2">Churn</span>
                          <span className="font-semibold text-ink">
                            {formatPercent(pt.churn_rate)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine
                  y={KPI_THRESHOLDS.churnRate.warningMax}
                  stroke="var(--status-danger)"
                  strokeDasharray="4 4"
                  label={{
                    value: `Ambang ${KPI_THRESHOLDS.churnRate.warningMax}%`,
                    position: "insideTopRight",
                    fontSize: 10,
                    fill: "var(--status-danger)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="churn_rate"
                  stroke="var(--ink-2)"
                  strokeWidth={1.5}
                  fill="url(#churnAreaGradient)"
                  isAnimationActive={!reducedMotion}
                  animationDuration={600}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: "var(--ink)",
                    stroke: "var(--surface)",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Card>
  );
}
