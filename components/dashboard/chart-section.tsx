import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { TrendPanel } from "@/components/charts/trend-panel";
import { PipelineLeadCard } from "@/components/charts/pipeline-lead-card";
import { CustomerRetentionCard } from "@/components/charts/customer-retention-card";
import { RfmHeatmap } from "@/components/charts/rfm-heatmap";
import { ChurnByRegionChart } from "@/components/charts/churn-by-region-chart";
import { CacByChannelChart } from "@/components/charts/cac-by-channel-chart";
import { CohortRetentionHeatmap } from "@/components/charts/cohort-retention-heatmap";
import { InsightBanner } from "@/components/dashboard/insight-banner";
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
      <Card className="col-span-12 order-3 border-status-danger-border bg-status-danger-bg">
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
    pipelineLead,
    retentionByTier,
  } = result.data;

  const overallClvCacRatio = cacByChannel.ok
    ? computeOverallClvCacRatio(cacByChannel.data)
    : 0;
  const cacRows = cacByChannel.ok ? cacByChannel.data : [];
  const cacIsEmpty =
    cacByChannel.ok &&
    !cacRows.some((row) => row.cac > 0 || row.new_customers > 0);

  // Bulan berjalan belum penuh: keluarkan dari grafik.
  const currentMonth = toIsoDate(new Date()).slice(0, 7);
  const trendData = monthlyTrend.ok
    ? monthlyTrend.data.filter(
        (point) => point.month.slice(0, 7) !== currentMonth
      )
    : [];

  const pipelineEmpty =
    pipelineLead.ok &&
    !pipelineLead.data.byStage.some((s) => s.lead_count > 0);
  const retentionEmpty =
    retentionByTier.ok &&
    !retentionByTier.data.some((d) => d.Reguler > 0 || d.Silver > 0 || d.Gold > 0);
  const rfmEmpty = rfm.ok && rfm.data.matrix.length === 0;
  const churnEmpty = churnByRegion.ok && churnByRegion.data.length === 0;
  const cohortEmpty = cohortRetention.ok && cohortRetention.data.length === 0;

  return (
    <>
      {churnByRegion.ok ? (
        <InsightBanner churnByRegion={churnByRegion.data} className="order-1" />
      ) : null}

      {/* Baris 2: Chart besar "Pendapatan dari waktu ke waktu" (lebar penuh) */}
      <div data-tour="trend" className="col-span-12 order-3">
        {monthlyTrend.ok ? (
          <TrendPanel data={trendData} />
        ) : (
          <ChartErrorCard
            title="Pendapatan dari waktu ke waktu gagal dimuat"
            message={monthlyTrend.error}
          />
        )}
      </div>

      {/* Baris 3: Pipeline lead (7 kolom) + Retensi pelanggan (5 kolom) */}
      {!pipelineEmpty ? (
        <div
          className={`col-span-12 order-4 ${
            retentionEmpty ? "xl:col-span-12" : "xl:col-span-7"
          }`}
        >
          {pipelineLead.ok ? (
            <PipelineLeadCard data={pipelineLead.data} />
          ) : (
            <ChartErrorCard
              title="Pipeline lead gagal dimuat"
              message={pipelineLead.error}
            />
          )}
        </div>
      ) : null}

      {!retentionEmpty ? (
        <div
          className={`col-span-12 order-4 ${
            pipelineEmpty ? "xl:col-span-12" : "xl:col-span-5"
          }`}
        >
          {retentionByTier.ok ? (
            <CustomerRetentionCard data={retentionByTier.data} />
          ) : (
            <ChartErrorCard
              title="Retensi pelanggan gagal dimuat"
              message={retentionByTier.error}
            />
          )}
        </div>
      ) : null}

      {/* Baris 4: Heatmap segmen (7 kolom) + Churn per wilayah (5 kolom) */}
      {!rfmEmpty ? (
        <div
          className={`col-span-12 order-5 ${
            churnEmpty ? "xl:col-span-12" : "xl:col-span-7"
          }`}
        >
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
      ) : null}

      {!churnEmpty ? (
        <div
          data-tour="churn"
          className={`col-span-12 order-5 ${
            rfmEmpty ? "xl:col-span-12" : "xl:col-span-5"
          }`}
        >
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
      ) : null}

      {/* Baris 5 kanan: Retensi cohort (8 kolom, berdampingan dengan NPS Gauge 4 kolom) */}
      {!cohortEmpty ? (
        <div className="col-span-12 order-6 xl:col-span-8">
          {cohortRetention.ok ? (
            <CohortRetentionHeatmap data={cohortRetention.data} />
          ) : (
            <ChartErrorCard
              title="Retensi Cohort gagal dimuat"
              message={cohortRetention.error}
            />
          )}
        </div>
      ) : null}

      {/* CAC per kanal (disembunyikan bila kosong) */}
      {!cacIsEmpty ? (
        <div className="col-span-12 order-7">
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
      ) : null}
    </>
  );
}
