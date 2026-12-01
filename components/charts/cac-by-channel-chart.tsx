"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import type { CacByChannelRow } from "@/lib/data/charts";
import { formatRupiahCompact } from "@/lib/format";
import { getClvCacStatus } from "@/lib/thresholds";

export interface CacByChannelChartProps {
  data: CacByChannelRow[];
  overallClvCacRatio: number;
}

function buildConclusion(data: CacByChannelRow[]): string {
  const nonZero = data.filter((d) => d.cac > 0);
  if (nonZero.length === 0) {
    return "Belum ada data biaya akuisisi per kanal";
  }
  const highest = [...nonZero].sort((a, b) => b.cac - a.cac)[0];
  return `Kanal ${highest.channel_name} mencatat CAC tertinggi ${formatRupiahCompact(highest.cac)}`;
}

export function CacByChannelChart({
  data,
  overallClvCacRatio,
}: CacByChannelChartProps) {
  const totalSpend = data.reduce((acc, d) => acc + d.total_spend, 0);
  const totalNew = data.reduce((acc, d) => acc + d.new_customers, 0);
  const avgCac = totalNew > 0 ? Math.round(totalSpend / totalNew) : 0;

  const conclusion = buildConclusion(data);
  const hasRatio = overallClvCacRatio > 0;
  const ratioStatus = hasRatio
    ? getClvCacStatus(overallClvCacRatio)
    : "neutral";
  const formattedRatio = hasRatio
    ? `${overallClvCacRatio.toLocaleString("id-ID", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })}x`
    : "–";

  if (data.length === 0) {
    return (
      <Card className="flex h-full flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">CAC per Kanal</p>
          <h2 className="mt-1 text-base font-semibold text-ink">{conclusion}</h2>
        </div>
        <p className="py-12 text-center text-sm text-ink-muted">
          Data biaya pemasaran atau pelanggan baru belum tersedia.
        </p>
      </Card>
    );
  }

  return (
    <Card className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted">
            CAC per Kanal &amp; Rasio CLV:CAC
          </p>
          <h2 className="mt-1 text-base font-semibold text-ink">{conclusion}</h2>
        </div>
        <StatusBadge
          status={ratioStatus}
          label={`CLV:CAC ${formattedRatio}`}
          className="shrink-0 tabular-nums"
        />
      </div>

      <div role="img" aria-label={conclusion} className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            margin={{ top: 20, right: 12, left: 4, bottom: 4 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="channel_name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--ink)", fontSize: 11 }}
            />
            <YAxis
              width={64}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              tickFormatter={(v: number) => formatRupiahCompact(v)}
            />
            <Tooltip
              formatter={(value) => [
                formatRupiahCompact(Number(value ?? 0)),
                "CAC",
              ]}
              contentStyle={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--border)",
                borderRadius: "var(--radius-control)",
                fontSize: "12px",
              }}
            />
            {avgCac > 0 ? (
              <ReferenceLine
                y={avgCac}
                stroke="var(--status-warning)"
                strokeDasharray="4 4"
              />
            ) : null}
            <Bar
              dataKey="cac"
              fill="var(--brand-accent)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="cac"
                position="top"
                formatter={(v) => formatRupiahCompact(Number(v ?? 0))}
                style={{
                  fill: "var(--ink)",
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
        <span>Garis batas: rata-rata CAC</span>
        <span className="font-semibold text-ink tabular-nums">
          {formatRupiahCompact(avgCac)}
        </span>
      </div>
    </Card>
  );
}
