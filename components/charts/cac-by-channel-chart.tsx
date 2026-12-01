"use client";

import { useState } from "react";
import { Megaphone } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ChartTooltipCard } from "@/components/charts/chart-tooltip";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";
import type { CacByChannelRow } from "@/lib/data/charts";
import { formatRupiahCompact } from "@/lib/format";
import { getClvCacStatus } from "@/lib/thresholds";

export interface CacByChannelChartProps {
  data: CacByChannelRow[];
  overallClvCacRatio: number;
}

function buildConclusion(data: CacByChannelRow[]): string {
  if (data.length === 0) {
    return "Belum ada data CAC per kanal";
  }
  const sorted = [...data].sort((a, b) => b.cac - a.cac);
  const highest = sorted[0];
  const lowest = sorted[sorted.length - 1];
  if (highest.channel_name === lowest.channel_name) {
    return `CAC ${highest.channel_name} sebesar ${formatRupiahCompact(highest.cac)}`;
  }
  return `CAC ${highest.channel_name} tertinggi (${formatRupiahCompact(highest.cac)}) vs ${lowest.channel_name}`;
}

export function CacByChannelChart({
  data,
  overallClvCacRatio,
}: CacByChannelChartProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeChannel, setActiveChannel] = useState<string | null>(null);
  const [showAvgLine, setShowAvgLine] = useState(true);

  const conclusion = buildConclusion(data);
  const avgCac =
    data.length > 0
      ? data.reduce((acc, r) => acc + r.cac, 0) / data.length
      : 0;

  const hasRatio = Number.isFinite(overallClvCacRatio) && overallClvCacRatio > 0;
  const ratioStatus = hasRatio
    ? getClvCacStatus(overallClvCacRatio)
    : "neutral";
  const formattedRatio = hasRatio
    ? `${overallClvCacRatio.toLocaleString("id-ID", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })}x`
    : "–";

  const highestChannel =
    data.length > 0
      ? [...data].sort((a, b) => b.cac - a.cac)[0].channel_name
      : null;
  const highlightedChannel = activeChannel ?? highestChannel;

  if (data.length === 0 || !data.some((r) => r.cac > 0 || r.new_customers > 0)) {
    return null;
  }

  return (
    <Card className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
            >
              <Megaphone className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-muted">
              CAC per Kanal &amp; Rasio CLV:CAC
            </p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">{conclusion}</h2>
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
            margin={{ top: 22, right: 16, left: 4, bottom: 4 }}
            onMouseLeave={() => setActiveChannel(null)}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="channel_name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--ink)", fontSize: 11 }}
            />
            <YAxis
              width={70}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              tickFormatter={(v: number) => formatRupiahCompact(v)}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-muted)", opacity: 0.45 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload as CacByChannelRow | undefined;
                if (!row) return null;
                const diffFromAvg =
                  avgCac > 0 ? ((row.cac - avgCac) / avgCac) * 100 : 0;
                const diffStr =
                  avgCac > 0
                    ? `${diffFromAvg >= 0 ? "+" : ""}${diffFromAvg.toFixed(0)}% vs rata-rata`
                    : undefined;
                return (
                  <ChartTooltipCard
                    title={row.channel_name}
                    rows={[
                      {
                        label: "CAC",
                        value: formatRupiahCompact(row.cac),
                        delta: diffStr,
                      },
                      {
                        label: "Rasio CLV:CAC",
                        value: `${row.clv_cac_ratio.toLocaleString("id-ID", {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}x`,
                      },
                    ]}
                  />
                );
              }}
            />
            {showAvgLine && avgCac > 0 ? (
              <ReferenceLine
                y={avgCac}
                stroke="var(--ink-3)"
                strokeDasharray="4 4"
                label={{
                  value: `Rata-rata ${formatRupiahCompact(avgCac)}`,
                  position: "insideTopRight",
                  fontSize: 10,
                  fill: "var(--ink-3)",
                }}
              />
            ) : null}
            <Bar
              dataKey="cac"
              radius={[6, 6, 0, 0]}
              isAnimationActive={!reducedMotion}
              animationDuration={600}
              onMouseEnter={(entry) => {
                const name = (entry as unknown as CacByChannelRow)?.channel_name;
                if (name) setActiveChannel(name);
              }}
            >
              {data.map((entry) => {
                const isHighlighted = entry.channel_name === highlightedChannel;
                return (
                  <Cell
                    key={entry.channel_name}
                    fill={
                      isHighlighted
                        ? "var(--brand-accent)"
                        : "color-mix(in srgb, var(--brand-accent) 25%, transparent)"
                    }
                  />
                );
              })}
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
        <button
          type="button"
          aria-pressed={showAvgLine}
          onClick={() => setShowAvgLine((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-control border border-border px-2 py-0.5 text-xs transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
            showAvgLine ? "text-ink" : "text-ink-muted line-through opacity-50"
          }`}
        >
          <span
            aria-hidden="true"
            className="h-0.5 w-3 border-t-2 border-dashed border-ink-3"
          />
          Rata-rata CAC
        </button>
        <span className="font-semibold text-ink tabular-nums">
          {formatRupiahCompact(avgCac)}
        </span>
      </div>
    </Card>
  );
}
