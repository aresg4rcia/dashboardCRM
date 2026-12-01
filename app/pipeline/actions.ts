"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { isLeadStage } from "@/lib/pipeline";

export interface MoveLeadStageResult {
  ok: boolean;
  error?: string;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Memindahkan lead ke tahap lain. Won/Lost mengisi closed_at; kembali ke
 * tahap terbuka mengosongkannya. Penulisan memakai klien admin karena RLS
 * hanya mengizinkan SELECT untuk peran publik.
 */
export async function moveLeadStage(
  leadId: string,
  nextStage: string
): Promise<MoveLeadStageResult> {
  const id = leadId.trim();
  if (!UUID_PATTERN.test(id)) {
    return { ok: false, error: "ID lead tidak valid." };
  }
  if (!isLeadStage(nextStage)) {
    return { ok: false, error: "Tahap pipeline tidak dikenal." };
  }

  const isClosed = nextStage === "Won" || nextStage === "Lost";
  const closedAt = isClosed ? new Date().toISOString() : null;

  try {
    const admin = createAdminClient();
    const { data: existing, error: readError } = await admin
      .from("leads")
      .select("id,stage")
      .eq("id", id)
      .maybeSingle();

    if (readError) {
      return { ok: false, error: `Gagal memeriksa lead: ${readError.message}` };
    }
    if (!existing) {
      return { ok: false, error: "Lead tidak ditemukan." };
    }
    if (existing.stage === nextStage) {
      return { ok: true };
    }

    const { error: updateError } = await admin
      .from("leads")
      .update({ stage: nextStage, closed_at: closedAt })
      .eq("id", id);

    if (updateError) {
      return {
        ok: false,
        error: `Gagal memindahkan lead: ${updateError.message}`,
      };
    }

    revalidatePath("/pipeline");
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kesalahan server tidak dikenal.";
    return { ok: false, error: `Kesalahan server: ${message}` };
  }
}
