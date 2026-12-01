import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { DeltaDirection } from "@/components/ui/kpi-card";

export interface KpiFilters {
  from?: string;
  to?: string;
  region?: string | null;
  branch?: string | null;
  segment?: string | null;
  channel?: string | null;
}

export interface KpiSummaryRow {
  revenue: number;
  active_customers: number;
  churn_rate: number;
  avg_clv: number;
  conversion_rate: number;
  clv_cac_ratio: number;
  nps: number;
  retention_rate: number;
}

export interface KpiWeeklyPoint {
  week_start: string;
  week_label: string;
  revenue: number;
  churn_rate: number;
  avg_clv: number;
  conversion_rate: number;
  nps: number;
}

export interface KpiDelta {
  value: number;
  direction: DeltaDirection;
}

export interface ExecutiveKpiData {
  period: {
    from: string;
    to: string;
    prevFrom: string;
    prevTo: string;
  };
  current: KpiSummaryRow;
  previous: KpiSummaryRow;
  deltas: {
    revenuePct: KpiDelta;
    churnPoints: KpiDelta;
    clvPct: KpiDelta;
    conversionPoints: KpiDelta;
    npsPoints: KpiDelta;
  };
  weeklySeries: KpiWeeklyPoint[];
  summaryTotals: {
    totalCustomers: number;
    totalTransactions: number;
  };
}

export type KpiQueryResult =
  | { ok: true; data: ExecutiveKpiData }
  | { ok: false; error: string };

function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function getDefaultPeriod(): { from: string; to: string } {
  const today = new Date();
  const from = addDays(today, -29);
  return {
    from: toIsoDate(from),
    to: toIsoDate(today),
  };
}

function computePreviousPeriod(fromIso: string, toIso: string) {
  const fromDate = parseIsoDate(fromIso);
  const toDate = parseIsoDate(toIso);
  const diffMs = toDate.getTime() - fromDate.getTime();
  const spanDays = Math.max(1, Math.round(diffMs / 86_400_000) + 1);

  const prevTo = addDays(fromDate, -1);
  const prevFrom = addDays(prevTo, -(spanDays - 1));

  return {
    prevFrom: toIsoDate(prevFrom),
    prevTo: toIsoDate(prevTo),
  };
}

function toDelta(diff: number): KpiDelta {
  if (Math.abs(diff) < 0.05) {
    return { value: 0, direction: "flat" };
  }
  return {
    value: diff,
    direction: diff > 0 ? "up" : "down",
  };
}

function toRelativeDelta(current: number, previous: number): KpiDelta {
  if (previous === 0) {
    return {
      value: current === 0 ? 0 : 100,
      direction: current === 0 ? "flat" : "up",
    };
  }
  const pct = ((current - previous) / previous) * 100;
  return toDelta(pct);
}

function normalizeSummaryRow(
  raw: Record<string, unknown> | null | undefined
): KpiSummaryRow {
  return {
    revenue: Number(raw?.revenue ?? 0),
    active_customers: Number(raw?.active_customers ?? 0),
    churn_rate: Number(raw?.churn_rate ?? 0),
    avg_clv: Number(raw?.avg_clv ?? 0),
    conversion_rate: Number(raw?.conversion_rate ?? 0),
    clv_cac_ratio: Number(raw?.clv_cac_ratio ?? 0),
    nps: Number(raw?.nps ?? 0),
    retention_rate: Number(raw?.retention_rate ?? 0),
  };
}

export async function getExecutiveKpis(
  filters: KpiFilters = {}
): Promise<KpiQueryResult> {
  await connection();

  try {
    const supabase = await createClient();
    const defaults = getDefaultPeriod();
    const from = filters.from ?? defaults.from;
    const to = filters.to ?? defaults.to;
    const { prevFrom, prevTo } = computePreviousPeriod(from, to);

    const commonFilters: Record<string, string | null> = {
      p_region: filters.region ?? null,
      p_segment: filters.segment ?? null,
      p_channel: filters.channel ?? null,
    };
    if (filters.branch) {
      commonFilters.p_branch = filters.branch;
    }

    const [curRes, prevRes, seriesRes, custCountRes, orderCountRes] =
      await Promise.all([
        supabase.rpc("kpi_summary", {
          p_from: from,
          p_to: to,
          ...commonFilters,
        }),
        supabase.rpc("kpi_summary", {
          p_from: prevFrom,
          p_to: prevTo,
          ...commonFilters,
        }),
        supabase.rpc("kpi_weekly_series", {
          p_from: from,
          p_to: to,
          ...commonFilters,
        }),
        supabase.from("customers").select("id", { count: "exact", head: true }),
        supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .gte("ordered_at", `${from}T00:00:00Z`)
          .lte("ordered_at", `${to}T23:59:59Z`),
      ]);

    if (curRes.error) {
      return {
        ok: false,
        error: `Gagal memuat ringkasan KPI: ${curRes.error.message}`,
      };
    }
    if (prevRes.error) {
      return {
        ok: false,
        error: `Gagal memuat periode pembanding KPI: ${prevRes.error.message}`,
      };
    }
    if (seriesRes.error) {
      return {
        ok: false,
        error: `Gagal memuat tren mingguan KPI: ${seriesRes.error.message}`,
      };
    }

    const curRaw = Array.isArray(curRes.data) ? curRes.data[0] : curRes.data;
    const prevRaw = Array.isArray(prevRes.data)
      ? prevRes.data[0]
      : prevRes.data;

    const current = normalizeSummaryRow(
      curRaw as Record<string, unknown> | undefined
    );
    const previous = normalizeSummaryRow(
      prevRaw as Record<string, unknown> | undefined
    );

    const weeklyRaw = Array.isArray(seriesRes.data) ? seriesRes.data : [];
    const weeklySeries: KpiWeeklyPoint[] = weeklyRaw.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        week_start: String(r.week_start ?? ""),
        week_label: String(r.week_label ?? ""),
        revenue: Number(r.revenue ?? 0),
        churn_rate: Number(r.churn_rate ?? 0),
        avg_clv: Number(r.avg_clv ?? 0),
        conversion_rate: Number(r.conversion_rate ?? 0),
        nps: Number(r.nps ?? 0),
      };
    });

    return {
      ok: true,
      data: {
        period: { from, to, prevFrom, prevTo },
        current,
        previous,
        deltas: {
          revenuePct: toRelativeDelta(current.revenue, previous.revenue),
          churnPoints: toDelta(current.churn_rate - previous.churn_rate),
          clvPct: toRelativeDelta(current.avg_clv, previous.avg_clv),
          conversionPoints: toDelta(
            current.conversion_rate - previous.conversion_rate
          ),
          npsPoints: toDelta(current.nps - previous.nps),
        },
        weeklySeries,
        summaryTotals: {
          totalCustomers: custCountRes.count ?? current.active_customers,
          totalTransactions: orderCountRes.count ?? 0,
        },
      },
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kesalahan koneksi database";
    return {
      ok: false,
      error: `Tidak dapat terhubung ke database: ${message}`,
    };
  }
}
