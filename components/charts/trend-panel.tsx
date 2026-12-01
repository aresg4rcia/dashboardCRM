"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import type { MonthlyTrendPoint } from "@/lib/data/charts";
import { formatPercent, formatRupiahCompact } from "@/lib/format";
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
  return d.toLocaleDateString("id-ID", { month: "short" });
}

function buildTrendConclusion(data: MonthlyTrendPoint[]): string {
  if (data.length < 2) {
    return `Tren pendapatan dan churn ${data.length} bulan terakhir`;
  }
  const first = data[0];
  const last = data[data.length - 1];
  const revDiffPct =
    first.revenue > 0
      ? ((last.revenue - first.revenue) / first.revenue) * 100
      : 0;
  const revDir = revDiffPct >= 0 ? "naik" : "turun";
  const revAbs = Math.abs(revDiffPct).toLocaleString("id-ID", {
    maximumFractionDigits: 1,
  });

  const churnDiff = last.churn_rate - first.churn_rate;
  const churnAbs = Math.abs(churnDiff).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const churnNote =
    Math.abs(churnDiff) < 0.2
      ? `churn stabil di ${formatPercent(last.churn_rate)}`
      : `churn ${churnDiff > 0 ? "naik" : "turun"} ${churnAbs} poin ke ${formatPercent(last.churn_rate)}`;

  return `Pendapatan ${revDir} ${revAbs}% dalam ${data.length} bulan, ${churnNote}`;
}

export function TrendPanel({ data }: TrendPanelProps) {
  const chartData: ChartPoint[] = data.map((d) => ({
    ...d,
    monthLabel: formatMonthShort(d.month),
  }));

  const conclusion = buildTrendConclusion(data);

  if (chartData.length === 0) {
    return (
      <Card className="flex h-full flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">
            Tren Bulanan
          </p>
          <h2 className="mt-1 text-base font-semibold text-ink">
            Belum ada data tren bulanan
          </h2>
        </div>
        <p className="py-12 text-center text-sm text-ink-muted">
          Data pesanan pada periode ini belum tersedia untuk menampilkan grafik.
        </p>
      </Card>
    );
  }

  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-ink-muted">
            Tren Pendapatan &amp; Churn ({chartData.length} Bulan)
          </p>
          <h2 className="mt-1 text-base font-semibold text-ink">{conclusion}</h2>
        </div>
        <div className="flex items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-brand-accent"
            />
            Pendapatan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-brand-black"
            />
            Churn Rate
          </span>
        </div>
      </div>

      <div
        role="img"
        aria-label={conclusion}
        className="flex flex-col gap-3"
      >
        {/* Panel Atas: Revenue */}
        <div>
          <p className="mb-1 text-xs font-medium text-ink-muted">
            Pendapatan Bulanan
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={chartData}
                syncId="exec-monthly-trend"
                margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="monthLabel"
                  hide
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  width={68}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
                  tickFormatter={(v: number) => formatRupiahCompact(v)}
                />
                <Tooltip
                  formatter={(value) => [
                    formatRupiahCompact(Number(value ?? 0)),
                    "Pendapatan",
                  ]}
                  labelFormatter={(label) => `Bulan ${String(label)}`}
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "var(--radius-control)",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--brand-accent)"
                  strokeWidth={2}
                  fill="var(--brand-accent-soft)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Panel Bawah: Churn Rate dengan garis ambang */}
        <div className="border-t border-border pt-3">
          <div className="mb-1 flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="font-medium">Tingkat Churn (%)</span>
            <span className="tabular-nums">
              Ambang: {KPI_THRESHOLDS.churnRate.healthyMax}% perhatian,{" "}
              {KPI_THRESHOLDS.churnRate.warningMax}% bahaya
            </span>
          </div>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={chartData}
                syncId="exec-monthly-trend"
                margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="monthLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
                />
                <YAxis
                  width={68}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  formatter={(value) => [
                    formatPercent(Number(value ?? 0)),
                    "Churn Rate",
                  ]}
                  labelFormatter={(label) => `Bulan ${String(label)}`}
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "var(--radius-control)",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={KPI_THRESHOLDS.churnRate.healthyMax}
                  stroke="var(--status-warning)"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  y={KPI_THRESHOLDS.churnRate.warningMax}
                  stroke="var(--status-danger)"
                  strokeDasharray="4 4"
                />
                <Line
                  type="monotone"
                  dataKey="churn_rate"
                  stroke="var(--brand-black)"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: "var(--brand-black)" }}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Card>
  );
}
