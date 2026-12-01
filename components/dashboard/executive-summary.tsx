import type { ReactNode } from "react";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CountUpValue } from "@/components/ui/count-up-value";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import type { DeltaDirection } from "@/components/ui/kpi-card";
import { KpiSparkline } from "@/components/charts/kpi-sparkline";
import { NpsGauge } from "@/components/charts/nps-gauge";
import { getExecutiveKpis } from "@/lib/data/kpi";
import { parseGlobalFilters, type RawSearchParams } from "@/lib/filters";
import {
  formatPercent,
  formatRupiahCompact,
  formatSignedPercent,
  formatSignedPoints,
} from "@/lib/format";
import {
  getClvStatus,
  getConversionStatus,
  getNpsStatus,
  getRevenueStatus,
} from "@/lib/thresholds";

const NPS_STATUS_LABELS: Record<StatusTone, string> = {
  healthy: "Sehat",
  warning: "Perhatian",
  danger: "Bahaya",
  opportunity: "Pembanding",
  neutral: "Pembanding",
};

const DELTA_STYLES: Record<StatusTone, { text: string; dot: string }> = {
  danger: { text: "text-status-danger", dot: "bg-status-danger" },
  warning: { text: "text-status-warning", dot: "bg-status-warning" },
  healthy: { text: "text-status-healthy", dot: "bg-status-healthy" },
  opportunity: { text: "text-ink-2", dot: "bg-ink-2" },
  neutral: { text: "text-ink-3", dot: "bg-ink-3" },
};

function buildNpsTitle(nps: number, deltaValue: number): string {
  if (Math.abs(deltaValue) < 0.05) {
    return `Skor NPS stabil di ${nps.toLocaleString("id-ID", { maximumFractionDigits: 1 })}`;
  }
  const dir = deltaValue > 0 ? "naik" : "turun";
  const absDelta = Math.abs(deltaValue).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `Skor NPS ${dir} ${absDelta} poin`;
}

function getChurnDeltaTone(direction: DeltaDirection): StatusTone {
  if (direction === "down") return "healthy";
  if (direction === "up") return "danger";
  return "neutral";
}

interface SeparateKpiCardProps {
  label: string;
  value: string;
  deltaPercent: string;
  subCaption: string;
  status: StatusTone;
  sparkline: ReactNode;
}

function SeparateKpiCard({
  label,
  value,
  deltaPercent,
  subCaption,
  status,
  sparkline,
}: SeparateKpiCardProps) {
  return (
    <Card className="col-span-12 sm:col-span-6 xl:col-span-3 flex flex-col justify-between gap-3">
      {/* Baris atas: label 12px abu kiri + chip delta titik & persen kanan */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-ink-2">{label}</p>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${DELTA_STYLES[status].text}`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full shrink-0 ${DELTA_STYLES[status].dot}`}
          />
          <span>{deltaPercent}</span>
        </span>
      </div>

      {/* Baris bawah: angka 28px semibold + keterangan kecil di kiri, garis tipis abu di kanan */}
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[28px] leading-tight font-semibold tracking-tight text-ink tabular-nums">
            <CountUpValue text={value} />
          </p>
          <p className="mt-1 truncate text-[11px] text-ink-3 tabular-nums">
            {subCaption}
          </p>
        </div>
        {sparkline}
      </div>
    </Card>
  );
}

export async function ExecutiveSummary({
  searchParams,
}: {
  searchParams?: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = searchParams ? await searchParams : {};
  const filters = parseGlobalFilters(rawParams);

  const result = await getExecutiveKpis({
    from: filters.from,
    to: filters.to,
    region: filters.region,
    branch: filters.branch,
    segment: filters.segment,
    channel: filters.channel,
  });

  if (!result.ok) {
    return (
      <Card className="col-span-12 order-2 border-status-danger-border bg-status-danger-bg">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-danger">
                Data ringkasan eksekutif gagal dimuat
              </h2>
              <p className="mt-1 text-sm text-ink">{result.error}</p>
            </div>
          </div>
          <StatusBadge status="danger" label="Koneksi Terkendala" />
        </div>
      </Card>
    );
  }

  const { current, previous, deltas, weeklySeries } = result.data;

  const revenueStatus = getRevenueStatus(deltas.revenuePct.value);
  const churnDeltaStatus = getChurnDeltaTone(deltas.churnPoints.direction);
  const clvStatus = getClvStatus(deltas.clvPct.value);
  const conversionStatus = getConversionStatus(current.conversion_rate);
  const npsStatus = getNpsStatus(current.nps);

  const revDiffAbs = current.revenue - previous.revenue;
  const revDiffText = `${revDiffAbs >= 0 ? "+" : "-"}${formatRupiahCompact(Math.abs(revDiffAbs))} vs periode lalu`;

  const clvDiffAbs = current.avg_clv - previous.avg_clv;
  const clvDiffText = `${clvDiffAbs >= 0 ? "+" : "-"}${formatRupiahCompact(Math.abs(clvDiffAbs))} vs periode lalu`;

  return (
    <>
      {/* Baris 1: 4 kartu KPI terpisah */}
      <div
        data-tour="kpi"
        className="col-span-12 order-2 grid grid-cols-12 gap-3"
      >
        <SeparateKpiCard
          label="Pendapatan"
          value={formatRupiahCompact(current.revenue)}
          deltaPercent={formatSignedPercent(deltas.revenuePct.value)}
          subCaption={revDiffText}
          status={revenueStatus}
          sparkline={
            <KpiSparkline
              data={weeklySeries.map((pt) => ({
                label: pt.week_label,
                value: pt.revenue,
              }))}
            />
          }
        />

        <SeparateKpiCard
          label="Tingkat Churn"
          value={formatPercent(current.churn_rate)}
          deltaPercent={formatSignedPoints(deltas.churnPoints.value)}
          subCaption={`${formatSignedPoints(deltas.churnPoints.value)} vs periode lalu`}
          status={churnDeltaStatus}
          sparkline={
            <KpiSparkline
              data={weeklySeries.map((pt) => ({
                label: pt.week_label,
                value: pt.churn_rate,
              }))}
            />
          }
        />

        <SeparateKpiCard
          label="Rata-rata CLV"
          value={formatRupiahCompact(current.avg_clv)}
          deltaPercent={formatSignedPercent(deltas.clvPct.value)}
          subCaption={clvDiffText}
          status={clvStatus}
          sparkline={
            <KpiSparkline
              data={weeklySeries.map((pt) => ({
                label: pt.week_label,
                value: pt.avg_clv,
              }))}
            />
          }
        />

        <SeparateKpiCard
          label="Tingkat Konversi"
          value={formatPercent(current.conversion_rate)}
          deltaPercent={formatSignedPoints(deltas.conversionPoints.value)}
          subCaption={`${formatSignedPoints(deltas.conversionPoints.value)} vs periode lalu`}
          status={conversionStatus}
          sparkline={
            <KpiSparkline
              data={weeklySeries.map((pt) => ({
                label: pt.week_label,
                value: pt.conversion_rate,
              }))}
            />
          }
        />
      </div>

      {/* Baris 5 kiri: Gauge NPS monokrom (4 kolom) */}
      <div className="col-span-12 order-6 xl:col-span-4">
        <NpsGauge
          title={buildNpsTitle(current.nps, deltas.npsPoints.value)}
          score={current.nps}
          deltaText={formatSignedPoints(deltas.npsPoints.value)}
          deltaDirection={deltas.npsPoints.direction}
          deltaPeriodLabel="vs periode lalu"
          status={npsStatus}
          statusLabel={NPS_STATUS_LABELS[npsStatus]}
        />
      </div>
    </>
  );
}
