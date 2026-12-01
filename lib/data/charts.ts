import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { KpiFilters } from "@/lib/data/kpi";

// ---------------------------------------------------------------------------
// Tipe Return
// ---------------------------------------------------------------------------

export interface MonthlyTrendPoint {
  month: string;
  revenue: number;
  churn_rate: number;
}

export interface ChurnByRegionRow {
  region_name: string;
  churn_rate: number;
  prev_churn_rate: number;
  delta_pp: number;
}

export interface ChurnByBranchRow {
  branch_name: string;
  region_name: string;
  churn_rate: number;
  prev_churn_rate: number;
  delta_pp: number;
}

export interface RfmMatrixCell {
  r_score: number;
  f_score: number;
  customer_count: number;
}

export interface CacByChannelRow {
  channel_name: string;
  cac: number;
  clv_cac_ratio: number;
  total_spend: number;
  new_customers: number;
}

export interface CohortRetentionRow {
  cohort_month: string;
  month_offset: number;
  retained_customers: number;
  cohort_size: number;
  retention_rate: number;
}

export interface RfmSegmentSummaryRow {
  rfm_segment: string;
  customer_count: number;
  revenue_12m: number;
}

export type ChartQueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface RfmChartsData {
  matrix: RfmMatrixCell[];
  segments: RfmSegmentSummaryRow[];
}

export interface AllChartsData {
  monthlyTrend: ChartQueryResult<MonthlyTrendPoint[]>;
  churnByRegion: ChartQueryResult<ChurnByRegionRow[]>;
  churnByBranch: ChartQueryResult<ChurnByBranchRow[]>;
  rfm: ChartQueryResult<RfmChartsData>;
  cacByChannel: ChartQueryResult<CacByChannelRow[]>;
  cohortRetention: ChartQueryResult<CohortRetentionRow[]>;
}

// ---------------------------------------------------------------------------
// Helper: konversi filter ke parameter RPC
// ---------------------------------------------------------------------------
function toRpcFilters(filters: KpiFilters, from: string, to: string) {
  const base: Record<string, string | null> = {
    p_from: from,
    p_to: to,
    p_region: filters.region ?? null,
    p_segment: filters.segment ?? null,
    p_channel: filters.channel ?? null,
  };
  if (filters.branch) {
    base.p_branch = filters.branch;
  }
  return base;
}

function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDefaultPeriod(): { from: string; to: string } {
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 29);
  return { from: toIsoDate(from), to: toIsoDate(today) };
}

// ---------------------------------------------------------------------------
// Fungsi publik: ambil semua data chart sekaligus (paralel)
// ---------------------------------------------------------------------------
export async function getAllChartsData(
  filters: KpiFilters = {}
): Promise<ChartQueryResult<AllChartsData>> {
  await connection();

  try {
    const supabase = await createClient();
    const defaults = getDefaultPeriod();
    const from = filters.from ?? defaults.from;
    const to = filters.to ?? defaults.to;
    const rpcParams = toRpcFilters(filters, from, to);

    const [trendRes, churnRegionRes, churnBranchRes, rfmRes, rfmSummaryRes, cacRes, cohortRes] =
      await Promise.all([
        supabase.rpc("monthly_trend", rpcParams),
        supabase.rpc("churn_by_region", rpcParams),
        filters.region
          ? supabase.rpc("churn_by_branch", rpcParams)
          : Promise.resolve({ data: [], error: null }),
        supabase.rpc("rfm_matrix", rpcParams),
        supabase.rpc("rfm_segment_summary", rpcParams),
        supabase.rpc("cac_by_channel", rpcParams),
        supabase.rpc("cohort_retention", rpcParams),
      ]);

    const monthlyTrend: ChartQueryResult<MonthlyTrendPoint[]> = trendRes.error
      ? { ok: false, error: `Gagal memuat tren bulanan: ${trendRes.error.message}` }
      : {
          ok: true,
          data: (Array.isArray(trendRes.data) ? trendRes.data : []).map((r) => {
            const row = r as Record<string, unknown>;
            return {
              month: String(row.month ?? ""),
              revenue: Number(row.revenue ?? 0),
              churn_rate: Number(row.churn_rate ?? 0),
            };
          }),
        };

    const churnByRegion: ChartQueryResult<ChurnByRegionRow[]> = churnRegionRes.error
      ? { ok: false, error: `Gagal memuat churn per wilayah: ${churnRegionRes.error.message}` }
      : {
          ok: true,
          data: (Array.isArray(churnRegionRes.data) ? churnRegionRes.data : []).map((r) => {
            const row = r as Record<string, unknown>;
            return {
              region_name: String(row.region_name ?? ""),
              churn_rate: Number(row.churn_rate ?? 0),
              prev_churn_rate: Number(row.prev_churn_rate ?? 0),
              delta_pp: Number(row.delta_pp ?? 0),
            };
          }),
        };

    const churnByBranch: ChartQueryResult<ChurnByBranchRow[]> = churnBranchRes.error
      ? { ok: false, error: `Gagal memuat churn per cabang: ${churnBranchRes.error.message}` }
      : {
          ok: true,
          data: (Array.isArray(churnBranchRes.data) ? churnBranchRes.data : []).map((r) => {
            const row = r as Record<string, unknown>;
            return {
              branch_name: String(row.branch_name ?? ""),
              region_name: String(row.region_name ?? ""),
              churn_rate: Number(row.churn_rate ?? 0),
              prev_churn_rate: Number(row.prev_churn_rate ?? 0),
              delta_pp: Number(row.delta_pp ?? 0),
            };
          }),
        };

    const rfm: ChartQueryResult<RfmChartsData> = rfmRes.error
      ? { ok: false, error: `Gagal memuat matriks RFM: ${rfmRes.error.message}` }
      : rfmSummaryRes.error
        ? { ok: false, error: `Gagal memuat ringkasan segmen RFM: ${rfmSummaryRes.error.message}` }
        : {
            ok: true,
            data: {
              matrix: (Array.isArray(rfmRes.data) ? rfmRes.data : []).map((r) => {
                const row = r as Record<string, unknown>;
                return {
                  r_score: Number(row.r_score ?? 0),
                  f_score: Number(row.f_score ?? 0),
                  customer_count: Number(row.customer_count ?? 0),
                };
              }),
              segments: (Array.isArray(rfmSummaryRes.data) ? rfmSummaryRes.data : []).map((r) => {
                const row = r as Record<string, unknown>;
                return {
                  rfm_segment: String(row.rfm_segment ?? ""),
                  customer_count: Number(row.customer_count ?? 0),
                  revenue_12m: Number(row.revenue_12m ?? 0),
                };
              }),
            },
          };

    const cacByChannel: ChartQueryResult<CacByChannelRow[]> = cacRes.error
      ? { ok: false, error: `Gagal memuat CAC per kanal: ${cacRes.error.message}` }
      : {
          ok: true,
          data: (Array.isArray(cacRes.data) ? cacRes.data : []).map((r) => {
            const row = r as Record<string, unknown>;
            return {
              channel_name: String(row.channel_name ?? ""),
              cac: Number(row.cac ?? 0),
              clv_cac_ratio: Number(row.clv_cac_ratio ?? 0),
              total_spend: Number(row.total_spend ?? 0),
              new_customers: Number(row.new_customers ?? 0),
            };
          }),
        };

    const cohortRetention: ChartQueryResult<CohortRetentionRow[]> = cohortRes.error
      ? { ok: false, error: `Gagal memuat retensi cohort: ${cohortRes.error.message}` }
      : {
          ok: true,
          data: (Array.isArray(cohortRes.data) ? cohortRes.data : []).map((r) => {
            const row = r as Record<string, unknown>;
            return {
              cohort_month: String(row.cohort_month ?? ""),
              month_offset: Number(row.month_offset ?? 0),
              retained_customers: Number(row.retained_customers ?? 0),
              cohort_size: Number(row.cohort_size ?? 0),
              retention_rate: Number(row.retention_rate ?? 0),
            };
          }),
        };

    return {
      ok: true,
      data: {
        monthlyTrend,
        churnByRegion,
        churnByBranch,
        rfm,
        cacByChannel,
        cohortRetention,
      },
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Tidak dapat terhubung ke database: ${message}` };
  }
}
