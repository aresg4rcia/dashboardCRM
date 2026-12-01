"use client";

import { useState } from "react";
import { Filter } from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LabelList,
  Cell,
} from "recharts";
import { EmptyState } from "@/components/ui/empty-state";
import { ChartTooltipCard } from "@/components/charts/chart-tooltip";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";
import type { LeadFunnelRow } from "@/lib/data/operational";
import { formatRupiahCompact } from "@/lib/format";

interface LeadFunnelChartProps {
  data: LeadFunnelRow[];
}

function deriveTitle(data: LeadFunnelRow[]): string {
  const wonRow = data.find((r) => r.stage === "Won");
  const totalRow = data.find((r) => r.stage === "Lead");
  if (!wonRow || !totalRow || totalRow.lead_count === 0)
    return "Pipeline Lead Belum Ada Data";

  const rate = Math.round((wonRow.lead_count / totalRow.lead_count) * 100);
  return `${rate}% lead berhasil ditutup dari ${totalRow.lead_count.toLocaleString("id-ID")} yang masuk`;
}

export function LeadFunnelChart({ data }: LeadFunnelChartProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeStage, setActiveStage] = useState<string | null>(null);
  const title = deriveTitle(data);
  const hasData = data.some((r) => r.lead_count > 0);
  const highlightedStage = activeStage ?? "Won";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
        >
          <Filter className="h-3.5 w-3.5" />
        </span>
        <p
          className="text-sm font-semibold leading-snug text-ink"
          aria-label={`Grafik funnel lead: ${title}`}
        >
          {title}
        </p>
      </div>

      {!hasData ? (
        <EmptyState
          title="Tidak ada data lead pada periode dan filter ini"
          hint="Perluas rentang tanggal atau reset filter wilayah dan kanal untuk melihat pipeline."
        />
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 56, bottom: 4, left: 0 }}
            aria-label={title}
            onMouseLeave={() => setActiveStage(null)}
          >
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" hide axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="stage"
              width={92}
              tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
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
              maxBarSize={28}
              isAnimationActive={!reducedMotion}
              animationDuration={600}
              onMouseEnter={(entry) => {
                const st = (entry as unknown as LeadFunnelRow)?.stage;
                if (st) setActiveStage(st);
              }}
            >
              {data.map((entry) => {
                const isHighlighted = entry.stage === highlightedStage;
                let fill: string;
                if (entry.stage === "Won") {
                  fill = isHighlighted
                    ? "var(--status-healthy)"
                    : "color-mix(in srgb, var(--status-healthy) 35%, transparent)";
                } else if (entry.stage === "Lost") {
                  fill = isHighlighted
                    ? "var(--status-neutral)"
                    : "color-mix(in srgb, var(--status-neutral) 30%, transparent)";
                } else {
                  fill = isHighlighted
                    ? "var(--brand-accent)"
                    : "color-mix(in srgb, var(--brand-accent) 25%, transparent)";
                }
                return <Cell key={entry.stage} fill={fill} />;
              })}
              <LabelList
                dataKey="lead_count"
                position="right"
                style={{
                  fontSize: 11,
                  fill: "var(--ink-muted)",
                  fontVariantNumeric: "tabular-nums",
                }}
                formatter={(v) => Number(v ?? 0).toLocaleString("id-ID")}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
