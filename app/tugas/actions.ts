"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export interface SetTaskStatusResult {
  ok: boolean;
  error?: string;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_STATUSES = new Set(["open", "done"]);

/** Mengubah status tugas (selesai / dibuka kembali) lewat klien admin. */
export async function setTaskStatus(
  taskId: string,
  nextStatus: string
): Promise<SetTaskStatusResult> {
  const id = taskId.trim();
  const status = nextStatus.trim();

  if (!UUID_PATTERN.test(id)) {
    return { ok: false, error: "ID tugas tidak valid." };
  }
  if (!VALID_STATUSES.has(status)) {
    return { ok: false, error: "Status tugas tidak dikenal." };
  }

  try {
    const admin = createAdminClient();
    const { data: existing, error: readError } = await admin
      .from("crm_tasks")
      .select("id,status")
      .eq("id", id)
      .maybeSingle();

    if (readError) {
      return { ok: false, error: `Gagal memeriksa tugas: ${readError.message}` };
    }
    if (!existing) {
      return { ok: false, error: "Tugas tidak ditemukan." };
    }
    if (existing.status === status) {
      return { ok: true };
    }

    const { error: updateError } = await admin
      .from("crm_tasks")
      .update({ status })
      .eq("id", id);

    if (updateError) {
      return {
        ok: false,
        error: `Gagal memperbarui tugas: ${updateError.message}`,
      };
    }

    revalidatePath("/tugas");
    revalidatePath("/operasional");
    revalidatePath("/pelanggan");
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kesalahan server tidak dikenal.";
    return { ok: false, error: `Kesalahan server: ${message}` };
  }
}
