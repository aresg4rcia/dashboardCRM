import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  STAGNANT_DAYS,
  isLeadStage,
  type PipelineLead,
  type PipelineOption,
} from "@/lib/pipeline";

export interface PipelineQuery {
  channel: string | null;
  owner: string | null;
}

export type PipelineDataResult =
  | {
      ok: true;
      leads: PipelineLead[];
      channels: PipelineOption[];
      owners: PipelineOption[];
    }
  | { ok: false; error: string };

interface RawLead {
  id: string;
  stage: string;
  value: number | string | null;
  created_at: string;
  closed_at: string | null;
  channel_id: number;
  owner_id: string;
}

interface RawChannel {
  id: number;
  name: string;
}

interface RawOwner {
  id: string;
  name: string;
}

/** Ambil seluruh baris dari tabel kecil dengan paginasi 1.000 baris. */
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

export async function getPipelineData(
  query: PipelineQuery
): Promise<PipelineDataResult> {
  await connection();

  try {
    const [leads, channels, owners] = await Promise.all([
      fetchAll<RawLead>(
        "leads",
        "id,stage,value,created_at,closed_at,channel_id,owner_id",
      ),
      fetchAll<RawChannel>("channels", "id,name"),
      fetchAll<RawOwner>("sales_owners", "id,name"),
    ]);

    const channelName = new Map(channels.map((c) => [c.id, c.name]));
    const ownerName = new Map(owners.map((o) => [o.id, o.name]));
    const now = Date.now();
    const dayMs = 86_400_000;

    const filtered = leads
      .filter((lead) => {
        if (query.channel && channelName.get(lead.channel_id) !== query.channel) {
          return false;
        }
        if (query.owner && lead.owner_id !== query.owner) return false;
        return true;
      })
      .map<PipelineLead>((lead) => {
        const ageMs = now - new Date(lead.created_at).getTime();
        const isClosed = lead.stage === "Won" || lead.stage === "Lost";
        return {
          id: lead.id,
          stage: isLeadStage(lead.stage) ? lead.stage : "Lead",
          value: Number(lead.value ?? 0),
          channel_name: channelName.get(lead.channel_id) ?? "-",
          owner_name: ownerName.get(lead.owner_id) ?? "-",
          created_at: lead.created_at,
          closed_at: lead.closed_at,
          age_days: Math.max(0, Math.floor(ageMs / dayMs)),
          // Tidak ada kolom aktivitas terakhir di tabel leads: created_at
          // dipakai sebagai proxy, mengikuti definisi stale_leads di
          // ops_task_summary (supabase/migrations/007_operational.sql).
          is_stagnant:
            !isClosed && lead.closed_at === null && ageMs > STAGNANT_DAYS * dayMs,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );

    return {
      ok: true,
      leads: filtered,
      channels: channels
        .map((c) => ({ id: String(c.id), name: c.name }))
        .sort((a, b) => a.name.localeCompare(b.name, "id")),
      owners: owners
        .map((o) => ({ id: o.id, name: o.name }))
        .sort((a, b) => a.name.localeCompare(b.name, "id")),
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kesalahan koneksi database";
    return { ok: false, error: `Gagal memuat pipeline: ${message}` };
  }
}
