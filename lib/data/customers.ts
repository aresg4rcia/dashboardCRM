import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------------
// Tipe data halaman Pelanggan
// ---------------------------------------------------------------------------

export type CustomerSortKey =
  | "customer_name"
  | "city"
  | "branch_name"
  | "tier"
  | "rfm_segment"
  | "revenue_12m"
  | "last_order_at";

export const CUSTOMER_SORT_KEYS: readonly CustomerSortKey[] = [
  "customer_name",
  "city",
  "branch_name",
  "tier",
  "rfm_segment",
  "revenue_12m",
  "last_order_at",
];

export interface CustomerListRow {
  customer_id: string;
  customer_name: string;
  city: string;
  branch_name: string;
  tier: string;
  rfm_segment: string;
  revenue_12m: number;
  last_order_at: string | null;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  tier: string;
  joined_at: string;
  branch_name: string;
  rfm_segment: string;
  risk_score: number;
  total_spend: number;
  order_count: number;
  last_order_at: string | null;
  last_order_amount: number | null;
  recent_orders: {
    id: string;
    ordered_at: string;
    total_amount: number;
  }[];
  latest_nps: {
    score: number;
    topic: string;
    responded_at: string;
  } | null;
  tasks: {
    id: string;
    type: string;
    status: string;
    due_at: string | null;
    note: string | null;
  }[];
}

export interface CustomerQuery {
  q: string;
  tier: string | null;
  segment: string | null;
  sort: CustomerSortKey;
  asc: boolean;
  page: number;
  pageSize: number;
}

export type CustomerListResult =
  | { ok: true; data: CustomerListRow[]; totalCount: number }
  | { ok: false; error: string };

export type CustomerProfileResult =
  | { ok: true; data: CustomerProfile }
  | { ok: false; error: string };

// ---------------------------------------------------------------------------
// Helper: baca tabel/view dengan paginasi 1.000 baris
// ---------------------------------------------------------------------------

async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  if (countError) throw new Error(countError.message);

  const pages: Promise<{ data: T[] | null; error: { message: string } | null }>[] = [];
  for (let from = 0; from < (count ?? 0); from += 1000) {
    pages.push(
      supabase
        .from(table)
        .select(columns)
        .range(from, from + 999) as unknown as Promise<{
        data: T[] | null;
        error: { message: string } | null;
      }>,
    );
  }
  const results = await Promise.all(pages);
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
  return results.flatMap((result) => result.data ?? []);
}

interface RawCustomer {
  id: string;
  name: string;
  city: string | null;
  tier: string;
  branch_id: string;
}
interface RawBranch {
  id: string;
  name: string;
}
interface RawMetrics {
  customer_id: string;
  rfm_segment: string | null;
  revenue_12m: number | string | null;
  last_order_at: string | null;
}

// ---------------------------------------------------------------------------
// 1. Daftar pelanggan — pencarian/filter/urut/paginasi di server
// ---------------------------------------------------------------------------

export async function getCustomers(
  query: CustomerQuery
): Promise<CustomerListResult> {
  await connection();

  try {
    const [customers, branches, metrics] = await Promise.all([
      fetchAll<RawCustomer>("customers", "id,name,city,tier,branch_id"),
      fetchAll<RawBranch>("branches", "id,name"),
      fetchAll<RawMetrics>(
        "customer_metrics",
        "customer_id,rfm_segment,revenue_12m,last_order_at",
      ),
    ]);

    const branchName = new Map(branches.map((b) => [b.id, b.name]));
    const metricByCustomer = new Map(
      metrics.map((m) => [m.customer_id, m]),
    );

    const allRows: CustomerListRow[] = customers.map((c) => {
      const metric = metricByCustomer.get(c.id);
      return {
        customer_id: c.id,
        customer_name: c.name,
        city: c.city ?? "-",
        branch_name: branchName.get(c.branch_id) ?? "-",
        tier: c.tier,
        rfm_segment: metric?.rfm_segment ?? "Lainnya",
        revenue_12m: Number(metric?.revenue_12m ?? 0),
        last_order_at: metric?.last_order_at ?? null,
      };
    });

    const needle = query.q.trim().toLocaleLowerCase("id-ID");
    const tier = query.tier?.trim() || null;
    const segment = query.segment?.trim() || null;

    const filtered = allRows.filter((row) => {
      if (tier && row.tier !== tier) return false;
      if (segment && row.rfm_segment !== segment) return false;
      if (!needle) return true;
      return (
        row.customer_name.toLocaleLowerCase("id-ID").includes(needle) ||
        row.city.toLocaleLowerCase("id-ID").includes(needle)
      );
    });

    const direction = query.asc ? 1 : -1;
    filtered.sort((a, b) => {
      const left = a[query.sort];
      const right = b[query.sort];
      if (left === null) return 1;
      if (right === null) return -1;
      const comparison =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right), "id");
      if (comparison !== 0) return comparison * direction;
      return a.customer_name.localeCompare(b.customer_name, "id");
    });

    const start = (query.page - 1) * query.pageSize;
    return {
      ok: true,
      data: filtered.slice(start, start + query.pageSize),
      totalCount: filtered.length,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Gagal memuat daftar pelanggan: ${message}` };
  }
}

// ---------------------------------------------------------------------------
// 2. Profil pelanggan untuk panel geser
// ---------------------------------------------------------------------------

export async function getCustomerProfile(
  customerId: string
): Promise<CustomerProfileResult> {
  await connection();

  try {
    const supabase = await createClient();
    const [customerRes, metricsRes, ordersRes, npsRes, tasksRes] =
      await Promise.all([
        supabase
          .from("customers")
          .select("id,name,email,phone,city,tier,joined_at,branch_id")
          .eq("id", customerId)
          .maybeSingle(),
        supabase
          .from("customer_metrics")
          .select(
            "rfm_segment,risk_score,revenue_12m,orders_12m,last_order_at",
          )
          .eq("customer_id", customerId)
          .maybeSingle(),
        supabase
          .from("orders")
          .select("id,ordered_at,total_amount")
          .eq("customer_id", customerId)
          .order("ordered_at", { ascending: false })
          .limit(10),
        supabase
          .from("nps_responses")
          .select("score,topic,responded_at")
          .eq("customer_id", customerId)
          .order("responded_at", { ascending: false })
          .limit(1),
        supabase
          .from("crm_tasks")
          .select("id,type,status,due_at,note")
          .eq("customer_id", customerId)
          .order("due_at", { ascending: false })
          .limit(10),
      ]);

    const firstError =
      customerRes.error ??
      metricsRes.error ??
      ordersRes.error ??
      npsRes.error ??
      tasksRes.error;
    if (firstError) throw new Error(firstError.message);

    const customer = customerRes.data as
      | {
          id: string;
          name: string;
          email: string | null;
          phone: string | null;
          city: string | null;
          tier: string;
          joined_at: string;
          branch_id: string;
        }
      | null;
    if (!customer) {
      return { ok: false, error: "Pelanggan tidak ditemukan." };
    }

    const { data: branch } = await supabase
      .from("branches")
      .select("name")
      .eq("id", customer.branch_id)
      .maybeSingle();

    const metric = metricsRes.data as
      | {
          rfm_segment: string | null;
          risk_score: number | string | null;
          revenue_12m: number | string | null;
          orders_12m: number | string | null;
          last_order_at: string | null;
        }
      | null;
    const orders = (ordersRes.data ?? []) as {
      id: string;
      ordered_at: string;
      total_amount: number | string;
    }[];
    const npsRows = (npsRes.data ?? []) as {
      score: number;
      topic: string;
      responded_at: string;
    }[];
    const taskRows = (tasksRes.data ?? []) as {
      id: string;
      type: string;
      status: string;
      due_at: string | null;
      note: string | null;
    }[];

    return {
      ok: true,
      data: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        city: customer.city,
        tier: customer.tier,
        joined_at: customer.joined_at,
        branch_name: (branch as { name?: string } | null)?.name ?? "-",
        rfm_segment: metric?.rfm_segment ?? "Lainnya",
        risk_score: Number(metric?.risk_score ?? 0),
        total_spend: Number(metric?.revenue_12m ?? 0),
        order_count: Number(metric?.orders_12m ?? 0),
        last_order_at: metric?.last_order_at ?? null,
        last_order_amount: orders.length > 0 ? Number(orders[0].total_amount) : null,
        recent_orders: orders.map((order) => ({
          id: order.id,
          ordered_at: order.ordered_at,
          total_amount: Number(order.total_amount),
        })),
        latest_nps: npsRows[0]
          ? {
              score: Number(npsRows[0].score),
              topic: npsRows[0].topic,
              responded_at: npsRows[0].responded_at,
            }
          : null,
        tasks: taskRows.map((task) => ({
          id: task.id,
          type: task.type,
          status: task.status,
          due_at: task.due_at,
          note: task.note,
        })),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Gagal memuat profil pelanggan: ${message}` };
  }
}
