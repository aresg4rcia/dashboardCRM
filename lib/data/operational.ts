import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { GlobalFilters } from "@/lib/filters";

// ---------------------------------------------------------------------------
// Tipe shared
// ---------------------------------------------------------------------------

export interface AtRiskCustomerRow {
  customer_id: string;
  customer_name: string;
  tier: string;
  rfm_segment: string;
  branch_name: string;
  region_name: string;
  sales_owner_name: string | null;
  last_order_at: string | null;
  revenue_12m: number;
  clv: number;
  risk_score: number;
  nps_topic: string | null;
  total_count: number;
}

export interface TaskSummaryRow {
  overdue_followup: number;
  stale_leads: number;
  new_at_risk: number;
  done_this_week: number;
}

export interface LeadFunnelRow {
  stage: string;
  lead_count: number;
  total_value: number;
  sort_order: number;
}

export interface ChannelConversionRow {
  channel_name: string;
  total_leads: number;
  won_leads: number;
  conversion_rate: number;
  total_value: number;
}

export type AtRiskResult =
  | { ok: true; data: AtRiskCustomerRow[]; totalCount: number }
  | { ok: false; error: string };

export type TaskSummaryResult =
  | { ok: true; data: TaskSummaryRow }
  | { ok: false; error: string };

export type LeadFunnelResult =
  | { ok: true; data: LeadFunnelRow[] }
  | { ok: false; error: string };

export type ChannelConversionResult =
  | { ok: true; data: ChannelConversionRow[] }
  | { ok: false; error: string };

// ---------------------------------------------------------------------------
// 1. getAtRiskCustomers — via RPC at_risk_customers (sort & paginasi server)
// ---------------------------------------------------------------------------

export interface AtRiskQueryOptions {
  sort?: "risk_score" | "revenue_12m" | "last_order_at";
  asc?: boolean;
  offset?: number;
  limit?: number;
}

export async function getAtRiskCustomers(
  filters: GlobalFilters,
  opts: AtRiskQueryOptions = {}
): Promise<AtRiskResult> {
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("at_risk_customers", {
      p_from: filters.from,
      p_to: filters.to,
      p_region: filters.region ?? null,
      p_segment: filters.segment ?? "At Risk",
      p_channel: filters.channel ?? null,
      p_branch: filters.branch ?? null,
      p_sort: opts.sort ?? "risk_score",
      p_asc: opts.asc ?? false,
      p_offset: opts.offset ?? 0,
      p_limit: opts.limit ?? 20,
    });

    if (error) {
      return { ok: false, error: `Gagal memuat pelanggan At Risk: ${error.message}` };
    }

    const rows = (data ?? []) as Record<string, unknown>[];
    const totalCount = rows.length > 0 ? Number(rows[0].total_count ?? 0) : 0;

    const mapped: AtRiskCustomerRow[] = rows.map((r) => ({
      customer_id: String(r.customer_id ?? ""),
      customer_name: String(r.customer_name ?? ""),
      tier: String(r.tier ?? ""),
      rfm_segment: String(r.rfm_segment ?? ""),
      branch_name: String(r.branch_name ?? "-"),
      region_name: String(r.region_name ?? "-"),
      sales_owner_name: r.sales_owner_name ? String(r.sales_owner_name) : null,
      last_order_at: r.last_order_at ? String(r.last_order_at) : null,
      revenue_12m: Number(r.revenue_12m ?? 0),
      clv: Number(r.clv ?? 0),
      risk_score: Number(r.risk_score ?? 0),
      nps_topic: r.nps_topic ? String(r.nps_topic) : null,
      total_count: totalCount,
    }));

    return { ok: true, data: mapped, totalCount };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Tidak dapat terhubung ke database: ${message}` };
  }
}

// ---------------------------------------------------------------------------
// 3. getTaskSummary — via RPC ops_task_summary
// ---------------------------------------------------------------------------

export async function getTaskSummary(
  filters: GlobalFilters
): Promise<TaskSummaryResult> {
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("ops_task_summary", {
      p_from: filters.from,
      p_to: filters.to,
      p_region: filters.region ?? null,
      p_segment: filters.segment ?? null,
      p_channel: filters.channel ?? null,
      p_branch: filters.branch ?? null,
    });

    if (error) {
      return { ok: false, error: `Gagal memuat ringkasan tugas: ${error.message}` };
    }

    const row = Array.isArray(data) ? (data[0] as Record<string, unknown>) : (data as Record<string, unknown>);

    return {
      ok: true,
      data: {
        overdue_followup: Number(row?.overdue_followup ?? 0),
        stale_leads: Number(row?.stale_leads ?? 0),
        new_at_risk: Number(row?.new_at_risk ?? 0),
        done_this_week: Number(row?.done_this_week ?? 0),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Tidak dapat terhubung ke database: ${message}` };
  }
}

// ---------------------------------------------------------------------------
// 4. getLeadFunnel — via RPC lead_funnel
// ---------------------------------------------------------------------------

export async function getLeadFunnel(
  filters: GlobalFilters
): Promise<LeadFunnelResult> {
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("lead_funnel", {
      p_from: filters.from,
      p_to: filters.to,
      p_region: filters.region ?? null,
      p_segment: filters.segment ?? null,
      p_channel: filters.channel ?? null,
      p_branch: filters.branch ?? null,
    });

    if (error) {
      return { ok: false, error: `Gagal memuat funnel lead: ${error.message}` };
    }

    const rows = ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      stage: String(r.stage ?? ""),
      lead_count: Number(r.lead_count ?? 0),
      total_value: Number(r.total_value ?? 0),
      sort_order: Number(r.sort_order ?? 0),
    }));

    return { ok: true, data: rows };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Tidak dapat terhubung ke database: ${message}` };
  }
}

// ---------------------------------------------------------------------------
// 5. getChannelConversion — via RPC channel_conversion
// ---------------------------------------------------------------------------

export async function getChannelConversion(
  filters: GlobalFilters
): Promise<ChannelConversionResult> {
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("channel_conversion", {
      p_from: filters.from,
      p_to: filters.to,
      p_region: filters.region ?? null,
      p_segment: filters.segment ?? null,
      p_channel: filters.channel ?? null,
      p_branch: filters.branch ?? null,
    });

    if (error) {
      return { ok: false, error: `Gagal memuat konversi kanal: ${error.message}` };
    }

    const rows = ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      channel_name: String(r.channel_name ?? ""),
      total_leads: Number(r.total_leads ?? 0),
      won_leads: Number(r.won_leads ?? 0),
      conversion_rate: Number(r.conversion_rate ?? 0),
      total_value: Number(r.total_value ?? 0),
    }));

    return { ok: true, data: rows };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Tidak dapat terhubung ke database: ${message}` };
  }
}
