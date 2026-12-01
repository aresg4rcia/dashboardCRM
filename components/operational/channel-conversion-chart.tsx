"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import { EmptyState } from "@/components/ui/empty-state";
import { ChartTooltipCard } from "@/components/charts/chart-tooltip";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";
import type { ChannelConversionRow } from "@/lib/data/operational";
import { formatPercent, formatRupiahCompact } from "@/lib/format";

interface ChannelConversionChartProps {
  data: ChannelConversionRow[];
}

const CONVERSION_THRESHOLD = 20; // persen — ambang konversi wajar

function deriveTitle(data: ChannelConversionRow[]): string {
  if (!data.length) return "Konversi Lead Belum Ada Data";
  const best = [...data].sort((a, b) => b.conversion_rate - a.conversion_rate)[0];
  if (!best || best.conversion_rate === 0)
    return "Belum ada lead yang ditutup di periode ini";
  return `${best.channel_name} paling efektif: konversi ${formatPercent(best.conversion_rate)}`;
}

export function ChannelConversionChart({ data }: ChannelConversionChartProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeChannel, setActiveChannel] = useState<string | null>(null);
  const [showThreshold, setShowThreshold] = useState(true);

  const title = deriveTitle(data);
  const hasData = data.some((r) => r.total_leads > 0);
  const bestChannel =
    data.length > 0
      ? [...data].sort((a, b) => b.conversion_rate - a.conversion_rate)[0]
          .channel_name
      : null;
  const highlightedChannel = activeChannel ?? bestChannel;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
          >
            <BarChart3 className="h-3.5 w-3.5" />
          </span>
          <p
            className="text-sm font-semibold leading-snug text-ink"
            aria-label={`Grafik konversi per kanal: ${title}`}
          >
            {title}
          </p>
        </div>

        {hasData ? (
          <button
            type="button"
            aria-pressed={showThreshold}
            onClick={() => setShowThreshold((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-control border border-border px-2 py-0.5 text-[11px] transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
              showThreshold ? "text-ink" : "text-ink-muted line-through opacity-50"
            }`}
          >
            <span
              aria-hidden="true"
              className="h-0.5 w-3 border-t-2 border-dashed border-ink-muted"
            />
            Ambang {CONVERSION_THRESHOLD}%
          </button>
        ) : null}
      </div>

      {!hasData ? (
        <EmptyState
          title="Tidak ada data konversi kanal pada periode ini"
          hint="Perluas rentang tanggal atau reset filter untuk melihat perbandingan antar kanal."
        />
      ) : (
        <ResponsiveContainer width="100%" height={204}>
          <BarChart
            data={data}
            margin={{ top: 16, right: 16, bottom: 0, left: 0 }}
            aria-label={title}
            onMouseLeave={() => setActiveChannel(null)}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="channel_name"
              tick={{ fontSize: 11, fill: "var(--ink)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => `${v}%`}
              tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-muted)", opacity: 0.45 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload as
                  | ChannelConversionRow
                  | undefined;
                if (!row) return null;
                const diffFromThreshold =
                  row.conversion_rate - CONVERSION_THRESHOLD;
                const deltaStr = `${diffFromThreshold >= 0 ? "+" : ""}${diffFromThreshold.toFixed(1)} poin vs ambang`;
                return (
                  <ChartTooltipCard
                    title={row.channel_name}
                    rows={[
                      {
                        label: "Konversi",
                        value: formatPercent(row.conversion_rate),
                        delta: deltaStr,
                      },
                      {
                        label: "Lead Won",
                        value: `${row.won_leads.toLocaleString("id-ID")} / ${row.total_leads.toLocaleString("id-ID")}`,
                      },
                      {
                        label: "Nilai Won",
                        value: formatRupiahCompact(row.total_value),
                      },
                    ]}
                  />
                );
              }}
            />
            {showThreshold ? (
              <ReferenceLine
                y={CONVERSION_THRESHOLD}
                stroke="var(--ink-muted)"
                strokeDasharray="4 4"
                label={{
                  value: `Ambang ${CONVERSION_THRESHOLD}%`,
                  position: "insideTopRight",
                  fontSize: 10,
                  fill: "var(--ink-muted)",
                }}
              />
            ) : null}
            <Bar
              dataKey="conversion_rate"
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
              isAnimationActive={!reducedMotion}
              animationDuration={600}
              onMouseEnter={(entry) => {
                const ch = (entry as unknown as ChannelConversionRow)
                  ?.channel_name;
                if (ch) setActiveChannel(ch);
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
                dataKey="conversion_rate"
                position="top"
                style={{
                  fontSize: 11,
                  fill: "var(--ink)",
                  fontVariantNumeric: "tabular-nums",
                }}
                formatter={(v) => `${Number(v ?? 0).toLocaleString("id-ID")}%`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
