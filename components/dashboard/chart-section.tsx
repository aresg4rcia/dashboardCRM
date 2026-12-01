import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { TrendPanel } from "@/components/charts/trend-panel";
import { RfmHeatmap } from "@/components/charts/rfm-heatmap";
import { ChurnByRegionChart } from "@/components/charts/churn-by-region-chart";
import { CacByChannelChart } from "@/components/charts/cac-by-channel-chart";
import { CohortRetentionHeatmap } from "@/components/charts/cohort-retention-heatmap";
import { KeyFindings } from "@/components/dashboard/key-findings";
import { getAllChartsData, type CacByChannelRow } from "@/lib/data/charts";
import {
  parseGlobalFilters,
  toIsoDate,
  type RawSearchParams,
} from "@/lib/filters";

function computeOverallClvCacRatio(rows: CacByChannelRow[]): number {
  const totalNew = rows.reduce((acc, r) => acc + r.new_customers, 0);
  if (totalNew > 0) {
    const weighted = rows.reduce(
      (acc, r) => acc + r.clv_cac_ratio * r.new_customers,
      0
    );
    return weighted / totalNew;
  }
  const positive = rows.filter((r) => r.clv_cac_ratio > 0);
  if (positive.length === 0) return 0;
  return (
    positive.reduce((acc, r) => acc + r.clv_cac_ratio, 0) / positive.length
  );
}

function ChartErrorCard({ title, message }: { title: string; message: string }) {
  return (
    <Card className="flex h-full flex-col justify-between gap-3 border-status-danger-border bg-status-danger-bg">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-status-danger"
          />
          <div>
            <h2 className="text-sm font-semibold text-status-danger">
              {title}
            </h2>
            <p className="mt-1 text-xs text-ink">{message}</p>
          </div>
        </div>
        <StatusBadge status="danger" label="Gagal Dimuat" />
      </div>
      <p className="text-xs text-ink-muted">
        Muat ulang halaman atau ubah filter untuk mencoba kembali.
      </p>
    </Card>
  );
}

export async function ChartSection({
  searchParams,
}: {
  searchParams?: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = searchParams ? await searchParams : {};
  const filters = parseGlobalFilters(rawParams);

  const result = await getAllChartsData({
    from: filters.from,
    to: filters.to,
    region: filters.region,
    branch: filters.branch,
    segment: filters.segment,
    channel: filters.channel,
  });

  if (!result.ok) {
    return (
      <Card className="col-span-12 order-4 border-status-danger-border bg-status-danger-bg">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-danger">
                Grafik analitik belum dapat dimuat
              </h2>
              <p className="mt-1 text-sm text-ink">{result.error}</p>
            </div>
          </div>
          <StatusBadge status="danger" label="Data Grafik Gagal" />
        </div>
      </Card>
    );
  }

  const {
    monthlyTrend,
    churnByRegion,
    churnByBranch,
    rfm,
    cacByChannel,
    cohortRetention,
  } = result.data;

  const overallClvCacRatio = cacByChannel.ok
    ? computeOverallClvCacRatio(cacByChannel.data)
    : 0;
  const cacRows = cacByChannel.ok ? cacByChannel.data : [];
  const cacIsEmpty =
    cacByChannel.ok &&
    !cacRows.some((row) => row.cac > 0 || row.new_customers > 0);

  // Bulan berjalan belum penuh: keluarkan dari grafik dan dari kalimat tren.
  const currentMonth = toIsoDate(new Date()).slice(0, 7);
  const trendData = monthlyTrend.ok
    ? monthlyTrend.data.filter(
        (point) => point.month.slice(0, 7) !== currentMonth
      )
    : [];
  const churnSpanClass = cacIsEmpty
    ? "md:col-span-12 xl:col-span-8"
    : "md:col-span-6 xl:col-span-4";

  return (
    <>
      <KeyFindings
        churnByRegion={churnByRegion.ok ? churnByRegion.data : []}
        cacByChannel={cacByChannel.ok ? cacByChannel.data : []}
        rfmSegments={rfm.ok ? rfm.data.segments : []}
        className="order-2"
      />

      <div className="col-span-12 order-4 grid grid-cols-12 gap-4 lg:gap-6">
        <div data-tour="trend" className="col-span-12 xl:col-span-7">
          {monthlyTrend.ok ? (
            <TrendPanel data={trendData} />
          ) : (
            <ChartErrorCard
              title="Tren Revenue & Churn gagal dimuat"
              message={monthlyTrend.error}
            />
          )}
        </div>

        <div className="col-span-12 xl:col-span-5">
          {rfm.ok ? (
            <RfmHeatmap
              matrix={rfm.data.matrix}
              segments={rfm.data.segments}
            />
          ) : (
            <ChartErrorCard
              title="Segmentasi RFM gagal dimuat"
              message={rfm.error}
            />
          )}
        </div>

        <div data-tour="churn" className={`col-span-12 ${churnSpanClass}`}>
          {churnByRegion.ok ? (
            <ChurnByRegionChart
              data={churnByRegion.data}
              branchData={churnByBranch.ok ? churnByBranch.data : []}
              selectedRegion={filters.region}
              selectedBranch={filters.branch}
            />
          ) : (
            <ChartErrorCard
              title="Churn per Wilayah gagal dimuat"
              message={churnByRegion.error}
            />
          )}
        </div>

        {!cacIsEmpty && (
          <div className="col-span-12 md:col-span-6 xl:col-span-4">
            {cacByChannel.ok ? (
              <CacByChannelChart
                data={cacRows}
                overallClvCacRatio={overallClvCacRatio}
              />
            ) : (
              <ChartErrorCard
                title="CAC per Kanal gagal dimuat"
                message={cacByChannel.error}
              />
            )}
          </div>
        )}

        <div className="col-span-12 xl:col-span-4">
          {cohortRetention.ok ? (
            <CohortRetentionHeatmap data={cohortRetention.data} />
          ) : (
            <ChartErrorCard
              title="Retensi Cohort gagal dimuat"
              message={cohortRetention.error}
            />
          )}
        </div>
      </div>
    </>
  );
}
