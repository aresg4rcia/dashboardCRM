"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LabelList,
  Cell,
} from "recharts";
import type { LeadFunnelRow } from "@/lib/data/operational";
import { formatRupiahCompact } from "@/lib/format";

interface LeadFunnelChartProps {
  data: LeadFunnelRow[];
}

const STAGE_COLOR: Record<string, string> = {
  Lead: "var(--color-brand-accent)",
  Qualified: "var(--color-brand-accent)",
  Proposal: "var(--color-brand-accent)",
  Negotiation: "var(--color-brand-accent)",
  Won: "var(--color-status-healthy)",
  Lost: "var(--color-status-neutral)",
};

function deriveTitle(data: LeadFunnelRow[]): string {
  const countOf = (stage: string): number =>
    data.find((r) => r.stage === stage)?.lead_count ?? 0;
  const won = countOf("Won");
  const lost = countOf("Lost");
  const decided = won + lost;
  if (decided <= 0) return "Pipeline Lead Belum Ada Data";

  // Win rate memakai lead yang sudah berkeputusan (Won + Lost), bukan total lead masuk.
  const rate = Math.min(100, Math.max(0, Math.round((won / decided) * 100)));
  return `${rate}% lead berhasil ditutup dari ${decided.toLocaleString("id-ID")} lead yang selesai (Won + Lost)`;
}

interface TooltipPayload {
  payload?: LeadFunnelRow;
}

function FunnelTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  if (!row) return null;
  return (
    <div className="rounded-control border border-border bg-surface px-3 py-2 text-xs shadow-card">
      <p className="font-semibold text-ink">{row.stage}</p>
      <p className="text-ink-muted">
        {row.lead_count.toLocaleString("id-ID")} lead
      </p>
      <p className="text-ink-muted">
        {formatRupiahCompact(row.total_value)} potensi
      </p>
    </div>
  );
}

export function LeadFunnelChart({ data }: LeadFunnelChartProps) {
  const title = deriveTitle(data);
  const hasData = data.some((r) => r.lead_count > 0);

  return (
    <div className="flex flex-col gap-3">
      <p
        className="text-sm font-semibold leading-snug text-ink"
        aria-label={`Grafik funnel lead: ${title}`}
      >
        {title}
      </p>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center gap-1 rounded-control border border-border bg-surface-muted/40 px-4 py-8 text-center">
          <p className="text-xs font-medium text-ink">
            Tidak ada data lead pada periode dan filter ini.
          </p>
          <p className="text-xs text-ink-muted">
            Perluas rentang tanggal atau reset filter wilayah dan kanal untuk melihat pipeline.
          </p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 60, bottom: 0, left: 0 }}
            aria-label={title}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="stage"
              width={90}
              tick={{ fontSize: 11, fill: "var(--color-ink-muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<FunnelTooltip />} cursor={{ fill: "var(--color-surface-muted)" }} />
            <Bar dataKey="lead_count" radius={[0, 4, 4, 0]} maxBarSize={28}>
              {data.map((entry) => (
                <Cell
                  key={entry.stage}
                  fill={STAGE_COLOR[entry.stage] ?? "var(--color-brand-accent)"}
                />
              ))}
              <LabelList
                dataKey="lead_count"
                position="right"
                style={{ fontSize: 11, fill: "var(--color-ink-muted)", fontVariantNumeric: "tabular-nums" }}
                formatter={(v) => Number(v ?? 0).toLocaleString("id-ID")}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
