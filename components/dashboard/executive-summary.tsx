import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi-card";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { KpiSparkline } from "@/components/charts/kpi-sparkline";
import { NpsGauge } from "@/components/charts/nps-gauge";
import { getExecutiveKpis } from "@/lib/data/kpi";
import {
  PERIOD_PRESET_LABELS,
  parseGlobalFilters,
  type RawSearchParams,
} from "@/lib/filters";
import {
  formatDateId,
  formatPercent,
  formatRupiahCompact,
  formatSignedPercent,
  formatSignedPoints,
} from "@/lib/format";
import {
  getChurnStatus,
  getClvStatus,
  getConversionStatus,
  getNpsStatus,
  getRevenueStatus,
} from "@/lib/thresholds";

const NPS_STATUS_LABELS: Record<StatusTone, string> = {
  healthy: "Sehat",
  warning: "Perhatian",
  danger: "Bahaya",
  opportunity: "Peluang",
  neutral: "Pembanding",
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
      <Card className="col-span-12 order-3 border-status-danger-border bg-status-danger-bg">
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

  const { period, current, deltas, weeklySeries } = result.data;

  const revenueStatus = getRevenueStatus(deltas.revenuePct.value);
  const churnStatus = getChurnStatus(current.churn_rate);
  const clvStatus = getClvStatus(deltas.clvPct.value);
  const conversionStatus = getConversionStatus(current.conversion_rate);
  const npsStatus = getNpsStatus(current.nps);

  return (
    <>
      <div className="col-span-12 order-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span>
          Periode: {formatDateId(period.from)} – {formatDateId(period.to)} (
          {PERIOD_PRESET_LABELS[filters.preset].toLowerCase()})
        </span>
        <span>
          Pembanding: {formatDateId(period.prevFrom)} –{" "}
          {formatDateId(period.prevTo)}
        </span>
      </div>

      <div
        data-tour="kpi"
        className="col-span-12 order-3 grid grid-cols-12 gap-4 lg:gap-6"
      >
        <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-9 xl:grid-cols-4">
          <KpiCard
            label="Pendapatan (Revenue)"
            value={formatRupiahCompact(current.revenue)}
            deltaValue={formatSignedPercent(deltas.revenuePct.value)}
            deltaDirection={deltas.revenuePct.direction}
            deltaPeriodLabel="vs periode lalu"
            status={revenueStatus}
            sparkline={
              <KpiSparkline
                status={revenueStatus}
                data={weeklySeries.map((pt) => ({
                  label: pt.week_label,
                  value: pt.revenue,
                }))}
              />
            }
          />

          <KpiCard
            label="Tingkat Churn"
            value={formatPercent(current.churn_rate)}
            deltaValue={formatSignedPoints(deltas.churnPoints.value)}
            deltaDirection={deltas.churnPoints.direction}
            deltaPeriodLabel="vs periode lalu"
            status={churnStatus}
            sparkline={
              <KpiSparkline
                status={churnStatus}
                data={weeklySeries.map((pt) => ({
                  label: pt.week_label,
                  value: pt.churn_rate,
                }))}
              />
            }
          />

          <KpiCard
            label="Rata-rata CLV"
            value={formatRupiahCompact(current.avg_clv)}
            deltaValue={formatSignedPercent(deltas.clvPct.value)}
            deltaDirection={deltas.clvPct.direction}
            deltaPeriodLabel="vs periode lalu"
            status={clvStatus}
            sparkline={
              <KpiSparkline
                status={clvStatus}
                data={weeklySeries.map((pt) => ({
                  label: pt.week_label,
                  value: pt.avg_clv,
                }))}
              />
            }
          />

          <KpiCard
            label="Tingkat Konversi"
            value={formatPercent(current.conversion_rate)}
            deltaValue={formatSignedPoints(deltas.conversionPoints.value)}
            deltaDirection={deltas.conversionPoints.direction}
            deltaPeriodLabel="vs periode lalu"
            status={conversionStatus}
            sparkline={
              <KpiSparkline
                status={conversionStatus}
                data={weeklySeries.map((pt) => ({
                  label: pt.week_label,
                  value: pt.conversion_rate,
                }))}
              />
            }
          />
        </div>

        <div className="col-span-12 xl:col-span-3">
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
      </div>
    </>
  );
}
