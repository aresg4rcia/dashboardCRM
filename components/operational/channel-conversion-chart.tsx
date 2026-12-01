"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import type { ChannelConversionRow } from "@/lib/data/operational";
import { formatPercent, formatRupiahCompact } from "@/lib/format";

interface ChannelConversionChartProps {
  data: ChannelConversionRow[];
}

const CONVERSION_THRESHOLD = 20; // persen — ambang konversi wajar

function deriveTitle(data: ChannelConversionRow[]): string {
  if (!data.length) return "Konversi Lead Belum Ada Data";
  const best = [...data].sort((a, b) => b.conversion_rate - a.conversion_rate)[0];
  if (!best || best.conversion_rate === 0) return "Belum ada lead yang ditutup di periode ini";
  return `${best.channel_name} paling efektif: konversi ${formatPercent(best.conversion_rate)}`;
}

interface TooltipPayload {
  payload?: ChannelConversionRow;
}

function ConversionTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  if (!row) return null;
  return (
    <div className="rounded-control border border-border bg-surface px-3 py-2 text-xs shadow-card">
      <p className="font-semibold text-ink">{row.channel_name}</p>
      <p className="text-ink-muted">
        {row.won_leads.toLocaleString("id-ID")} dari{" "}
        {row.total_leads.toLocaleString("id-ID")} lead
      </p>
      <p className="text-ink-muted">
        Konversi: {formatPercent(row.conversion_rate)}
      </p>
      <p className="text-ink-muted">
        Nilai Won: {formatRupiahCompact(row.total_value)}
      </p>
    </div>
  );
}

export function ChannelConversionChart({ data }: ChannelConversionChartProps) {
  const title = deriveTitle(data);
  const hasData = data.some((r) => r.total_leads > 0);

  return (
    <div className="flex flex-col gap-3">
      <p
        className="text-sm font-semibold leading-snug text-ink"
        aria-label={`Grafik konversi per kanal: ${title}`}
      >
        {title}
      </p>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center gap-1 rounded-control border border-border bg-surface-muted/40 px-4 py-8 text-center">
          <p className="text-xs font-medium text-ink">
            Tidak ada data konversi kanal pada periode dan filter ini.
          </p>
          <p className="text-xs text-ink-muted">
            Perluas rentang tanggal atau reset filter untuk melihat perbandingan antar kanal.
          </p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart
            data={data}
            margin={{ top: 8, right: 48, bottom: 0, left: 0 }}
            aria-label={title}
          >
            <XAxis
              dataKey="channel_name"
              tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => `${v}%`}
              tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              content={<ConversionTooltip />}
              cursor={{ fill: "var(--color-surface-muted)" }}
            />
            <ReferenceLine
              y={CONVERSION_THRESHOLD}
              stroke="var(--color-ink-muted)"
              strokeDasharray="4 3"
              label={{
                value: `Ambang ${CONVERSION_THRESHOLD}%`,
                position: "right",
                fontSize: 10,
                fill: "var(--color-ink-muted)",
              }}
            />
            <Bar
              dataKey="conversion_rate"
              fill="var(--color-brand-accent)"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
            >
              <LabelList
                dataKey="conversion_rate"
                position="top"
                style={{ fontSize: 11, fill: "var(--color-ink)", fontVariantNumeric: "tabular-nums" }}
                formatter={(v) => `${Number(v ?? 0).toLocaleString("id-ID")}%`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
