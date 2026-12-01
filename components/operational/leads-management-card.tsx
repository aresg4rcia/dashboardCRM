"use client";

import { useState } from "react";
import { Filter } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ChartTooltipCard } from "@/components/charts/chart-tooltip";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";
import type {
  ChannelConversionRow,
  LeadFunnelRow,
} from "@/lib/data/operational";
import { formatPercent, formatRupiahCompact } from "@/lib/format";

export interface LeadsManagementCardProps {
  funnel: LeadFunnelRow[];
  channels: ChannelConversionRow[];
  funnelError?: string;
  channelError?: string;
}

const TABS = [
  { value: "tahap", label: "Tahap" },
  { value: "sumber", label: "Sumber" },
] as const;

const ACCENT_TINTS = [
  "var(--brand-accent)",
  "var(--accent-400)",
  "var(--accent-200)",
  "var(--accent-100)",
  "var(--accent-50)",
] as const;

export function LeadsManagementCard({
  funnel,
  channels,
  funnelError,
  channelError,
}: LeadsManagementCardProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [tab, setTab] = useState<"tahap" | "sumber">("tahap");

  const sortedChannels = [...channels].sort(
    (a, b) => b.conversion_rate - a.conversion_rate
  );

  const hasFunnel = funnel.some((r) => r.lead_count > 0);
  const hasChannels = sortedChannels.some((r) => r.total_leads > 0);

  const wonRow = funnel.find((r) => r.stage === "Won");
  const leadRow = funnel.find((r) => r.stage === "Lead");
  const funnelConclusion =
    wonRow && leadRow && leadRow.lead_count > 0
      ? `${Math.round((wonRow.lead_count / leadRow.lead_count) * 100)}% lead berhasil ditutup dari ${leadRow.lead_count.toLocaleString("id-ID")} yang masuk`
      : "Belum ada data pipeline lead";

  const bestChannel = sortedChannels[0];
  const channelConclusion =
    bestChannel && bestChannel.conversion_rate > 0
      ? `${bestChannel.channel_name} paling efektif dengan konversi ${formatPercent(bestChannel.conversion_rate)}`
      : "Belum ada lead yang ditutup pada periode ini";

  const activeError = tab === "tahap" ? funnelError : channelError;

  return (
    <Card className="col-span-12 order-2 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-50 text-brand-accent"
            >
              <Filter className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-2">Manajemen Lead</p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">
            {tab === "tahap" ? funnelConclusion : channelConclusion}
          </h2>
        </div>

        <SegmentedControl
          ariaLabel="Tampilan manajemen lead"
          variant="underline"
          options={TABS}
          value={tab}
          onChange={setTab}
        />
      </div>

      {activeError ? (
        <p className="rounded-control border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-status-danger">
          {activeError}
        </p>
      ) : tab === "tahap" ? (
        !hasFunnel ? (
          <EmptyState
            title="Tidak ada data lead pada periode ini"
            hint="Perluas rentang tanggal atau reset filter wilayah dan kanal di atas."
          />
        ) : (
          <div role="img" aria-label={funnelConclusion} className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={funnel}
                layout="vertical"
                margin={{ top: 4, right: 64, bottom: 4, left: 4 }}
              >
                <CartesianGrid horizontal={false} stroke="var(--grid-line)" />
                <XAxis type="number" hide axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="stage"
                  width={96}
                  tick={{ fontSize: 11, fill: "var(--ink-2)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-muted)", opacity: 0.45 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0]?.payload as LeadFunnelRow | undefined;
                    if (!row) return null;
                    return (
                      <ChartTooltipCard
                        title={row.stage}
                        rows={[
                          {
                            label: "Jumlah Lead",
                            value: row.lead_count.toLocaleString("id-ID"),
                          },
                          {
                            label: "Nilai Potensi",
                            value: formatRupiahCompact(row.total_value),
                          },
                        ]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="lead_count"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={26}
                  isAnimationActive={!reducedMotion}
                  animationDuration={600}
                >
                  {funnel.map((entry, idx) => (
                    <Cell
                      key={entry.stage}
                      fill={ACCENT_TINTS[Math.min(idx, ACCENT_TINTS.length - 1)]}
                    />
                  ))}
                  <LabelList
                    dataKey="lead_count"
                    position="right"
                    style={{
                      fontSize: 11,
                      fill: "var(--ink-2)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                    formatter={(v) => Number(v ?? 0).toLocaleString("id-ID")}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )
      ) : !hasChannels ? (
        <EmptyState
          title="Tidak ada data konversi kanal pada periode ini"
          hint="Perluas rentang tanggal atau reset filter untuk melihat perbandingan antar kanal."
        />
      ) : (
        <div role="img" aria-label={channelConclusion} className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={sortedChannels}
              layout="vertical"
              margin={{ top: 4, right: 64, bottom: 4, left: 4 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--grid-line)" />
              <XAxis
                type="number"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "var(--ink-3)" }}
                tickFormatter={(v: number) => `${v}%`}
              />
              <YAxis
                type="category"
                dataKey="channel_name"
                width={96}
                tick={{ fontSize: 11, fill: "var(--ink-2)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--surface-muted)", opacity: 0.45 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0]?.payload as
                    | ChannelConversionRow
                    | undefined;
                  if (!row) return null;
                  return (
                    <ChartTooltipCard
                      title={row.channel_name}
                      rows={[
                        {
                          label: "Konversi",
                          value: formatPercent(row.conversion_rate),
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
              <Bar
                dataKey="conversion_rate"
                radius={[0, 6, 6, 0]}
                maxBarSize={26}
                isAnimationActive={!reducedMotion}
                animationDuration={600}
              >
                {sortedChannels.map((entry, idx) => (
                  <Cell
                    key={entry.channel_name}
                    fill={ACCENT_TINTS[Math.min(idx, ACCENT_TINTS.length - 1)]}
                  />
                ))}
                <LabelList
                  dataKey="conversion_rate"
                  position="right"
                  style={{
                    fontSize: 11,
                    fill: "var(--ink-2)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                  formatter={(v) => formatPercent(Number(v ?? 0))}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
