"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, MapPin } from "lucide-react";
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
import { EmptyState } from "@/components/ui/empty-state";
import { ChartTooltipCard } from "@/components/charts/chart-tooltip";
import { usePrefersReducedMotion } from "@/components/charts/use-reduced-motion";
import type { ChurnByBranchRow, ChurnByRegionRow } from "@/lib/data/charts";
import { formatPercent, formatSignedPoints } from "@/lib/format";
import { KPI_THRESHOLDS } from "@/lib/thresholds";

export interface ChurnByRegionChartProps {
  data: ChurnByRegionRow[];
  branchData?: ChurnByBranchRow[];
  selectedRegion?: string | null;
  selectedBranch?: string | null;
}

interface BarItem {
  name: string;
  churn_rate: number;
  prev_churn_rate: number;
  delta_pp: number;
}

function getBarColor(churnRate: number): string {
  if (churnRate > KPI_THRESHOLDS.churnRate.warningMax) {
    return "var(--status-danger)";
  }
  return "var(--ink-2)";
}

function buildConclusion(
  items: BarItem[],
  isBranchLevel: boolean,
  selectedRegion?: string | null
): string {
  if (items.length === 0) {
    return isBranchLevel
      ? `Belum ada data churn cabang di ${selectedRegion ?? "wilayah ini"}`
      : "Belum ada data churn per wilayah";
  }
  const top = items[0];
  if (top.churn_rate > KPI_THRESHOLDS.churnRate.warningMax) {
    return `${top.name} mencatat churn tertinggi ${formatPercent(top.churn_rate)}`;
  }
  return isBranchLevel
    ? `Cabang di ${selectedRegion} di bawah ambang bahaya (tertinggi ${top.name} ${formatPercent(top.churn_rate)})`
    : `Semua wilayah di bawah ambang bahaya (tertinggi ${top.name} ${formatPercent(top.churn_rate)})`;
}

export function ChurnByRegionChart({
  data,
  branchData = [],
  selectedRegion = null,
  selectedBranch = null,
}: ChurnByRegionChartProps) {
  const reducedMotion = usePrefersReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isBranchLevel = Boolean(selectedRegion && branchData.length > 0);
  const rawItems: BarItem[] = isBranchLevel
    ? branchData.map((b) => ({
        name: b.branch_name,
        churn_rate: b.churn_rate,
        prev_churn_rate: b.prev_churn_rate,
        delta_pp: b.delta_pp,
      }))
    : data.map((r) => ({
        name: r.region_name,
        churn_rate: r.churn_rate,
        prev_churn_rate: r.prev_churn_rate,
        delta_pp: r.delta_pp,
      }));

  const sorted = [...rawItems].sort((a, b) => b.churn_rate - a.churn_rate);
  const conclusion = buildConclusion(sorted, isBranchLevel, selectedRegion);
  const dangerItems = sorted.filter(
    (r) => r.churn_rate > KPI_THRESHOLDS.churnRate.warningMax
  );

  const qs = searchParams.toString();
  const operationalHref = qs ? `/operasional?${qs}` : "/operasional";

  function handleBarClick(itemName: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (!selectedRegion) {
      next.set("region", itemName);
      next.delete("branch");
      router.push(`${pathname}?${next.toString()}`);
    } else if (!selectedBranch || selectedBranch !== itemName) {
      next.set("region", selectedRegion);
      next.set("branch", itemName);
      router.push(`${pathname}?${next.toString()}`);
    } else {
      router.push(operationalHref);
    }
  }

  if (sorted.length === 0) {
    return (
      <Card className="flex h-full flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
            >
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-muted">
              {isBranchLevel ? `Churn Cabang (${selectedRegion})` : "Churn per Wilayah"}
            </p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">{conclusion}</h2>
        </div>
        <EmptyState
          title="Belum ada data churn pada filter ini"
          hint="Perluas periode atau reset filter wilayah dan cabang di bagian atas."
        />
      </Card>
    );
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
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-medium text-ink-muted">
              {isBranchLevel
                ? `Churn per Cabang — ${selectedRegion}`
                : "Churn per Wilayah (Klik bar untuk drill-down)"}
            </p>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-ink">{conclusion}</h2>
        </div>
      </div>

      <div role="img" aria-label={conclusion} className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={sorted}
            layout="vertical"
            margin={{ top: 12, right: 48, left: 4, bottom: 4 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="var(--grid-line)"
            />
            <XAxis
              type="number"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              tickFormatter={(v: number) => `${v}%`}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={126}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--ink)", fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-muted)", opacity: 0.5 }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0]?.payload as BarItem | undefined;
                if (!row) return null;
                const hint = !selectedRegion
                  ? "Klik untuk lihat cabang"
                  : selectedBranch === row.name
                    ? "Klik untuk buka daftar pelanggan"
                    : "Klik untuk filter cabang ini";
                return (
                  <ChartTooltipCard
                    title={row.name}
                    rows={[
                      {
                        label: "Churn",
                        value: formatPercent(row.churn_rate),
                        delta: formatSignedPoints(row.delta_pp),
                      },
                      {
                        label: "Periode lalu",
                        value: formatPercent(row.prev_churn_rate),
                      },
                    ]}
                    hint={hint}
                  />
                );
              }}
            />
            <ReferenceLine
              x={KPI_THRESHOLDS.churnRate.warningMax}
              stroke="var(--status-danger)"
              strokeDasharray="4 4"
              label={{
                value: `Ambang ${KPI_THRESHOLDS.churnRate.warningMax}%`,
                position: "insideTopRight",
                fontSize: 10,
                fill: "var(--status-danger)",
              }}
            />
            <Bar
              dataKey="churn_rate"
              radius={[0, 6, 6, 0]}
              isAnimationActive={!reducedMotion}
              animationDuration={600}
              className="cursor-pointer"
              onClick={(entry) => {
                const name = (entry as unknown as BarItem)?.name;
                if (name) handleBarClick(name);
              }}
            >
              {sorted.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={getBarColor(entry.churn_rate)}
                />
              ))}
              <LabelList
                dataKey="churn_rate"
                position="right"
                formatter={(v) => formatPercent(Number(v ?? 0))}
                style={{
                  fill: "var(--ink)",
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Penanda status berbasis teks + ikon + tautan Level 4 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
        {dangerItems.length > 0 ? (
          <div className="flex items-center gap-1.5 text-status-danger">
            <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>
              Di atas {KPI_THRESHOLDS.churnRate.warningMax}%:{" "}
              <strong className="font-semibold">
                {dangerItems.map((r) => r.name).join(", ")}
              </strong>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-status-healthy">
            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>
              Di bawah ambang {KPI_THRESHOLDS.churnRate.warningMax}%
            </span>
          </div>
        )}

        <Link
          href={operationalHref}
          className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:underline"
        >
          <span>Daftar pelanggan</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  );
}
