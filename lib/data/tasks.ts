import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type TaskStatus = "open" | "done";

export interface TaskRow {
  id: string;
  customer_id: string;
  customer_name: string;
  type: string;
  status: TaskStatus;
  due_at: string | null;
  note: string | null;
  created_at: string;
  /** Dipakai untuk grup "Selesai (7 hari terakhir)". */
  is_recent_done: boolean;
}

export interface TaskOption {
  id: string;
  name: string;
}

export type TasksResult =
  | { ok: true; data: TaskRow[]; customers: TaskOption[] }
  | { ok: false; error: string };

interface RawTask {
  id: string;
  customer_id: string;
  type: string;
  status: string;
  due_at: string | null;
  note: string | null;
  created_at: string;
}

interface RawCustomer {
  id: string;
  name: string;
}

const RECENT_DAYS = 7;
const dayMs = 86_400_000;

async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  if (countError) throw new Error(countError.message);

  const pages: Promise<{ data: T[] | null; error: { message: string } | null }>[] =
    [];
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

export async function getTasksData(): Promise<TasksResult> {
  await connection();

  try {
    const [tasks, customers] = await Promise.all([
      fetchAll<RawTask>(
        "crm_tasks",
        "id,customer_id,type,status,due_at,note,created_at",
      ),
      fetchAll<RawCustomer>("customers", "id,name"),
    ]);

    const customerName = new Map(customers.map((c) => [c.id, c.name]));
    const cutoff = Date.now() - RECENT_DAYS * dayMs;

    const data = tasks
      .filter((task) => {
        if (task.status !== "done") return true;
        // crm_tasks tidak punya completed_at: created_at dipakai sebagai
        // proxy, mengikuti definisi done_this_week di ops_task_summary.
        return new Date(task.created_at).getTime() >= cutoff;
      })
      .map<TaskRow>((task) => ({
        id: task.id,
        customer_id: task.customer_id,
        customer_name: customerName.get(task.customer_id) ?? "Pelanggan",
        type: task.type,
        status: task.status === "done" ? "done" : "open",
        due_at: task.due_at,
        note: task.note,
        created_at: task.created_at,
        is_recent_done:
          task.status === "done" &&
          new Date(task.created_at).getTime() >= cutoff,
      }))
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "open" ? -1 : 1;
        if (a.status === "done") {
          return b.created_at.localeCompare(a.created_at);
        }
        if (!a.due_at) return 1;
        if (!b.due_at) return -1;
        return a.due_at.localeCompare(b.due_at);
      });

    return {
      ok: true,
      data,
      customers: customers
        .map((c) => ({ id: c.id, name: c.name }))
        .sort((a, b) => a.name.localeCompare(b.name, "id")),
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Gagal memuat tugas: ${message}` };
  }
}
