"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export interface CreateTaskInput {
  customer_id: string;
  owner_id: string;
  type: "Telepon" | "WhatsApp" | "Email";
  due_at: string;   // ISO 8601 datetime string
  note: string;
}

export interface CreateTaskResult {
  ok: boolean;
  error?: string;
}

const VALID_TYPES = new Set(["Telepon", "WhatsApp", "Email"]);

export async function createTask(
  formData: FormData
): Promise<CreateTaskResult> {
  // -------------------------------------------------------------------------
  // Validasi server-side
  // -------------------------------------------------------------------------
  const customer_id = formData.get("customer_id")?.toString().trim() ?? "";
  const owner_id    = formData.get("owner_id")?.toString().trim() ?? "";
  const type        = formData.get("type")?.toString().trim() ?? "";
  const due_at      = formData.get("due_at")?.toString().trim() ?? "";
  const note        = formData.get("note")?.toString().trim() ?? "";

  if (!customer_id) {
    return { ok: false, error: "ID pelanggan tidak boleh kosong." };
  }
  if (!owner_id) {
    return { ok: false, error: "Sales owner wajib dipilih." };
  }
  if (!VALID_TYPES.has(type)) {
    return {
      ok: false,
      error: "Jenis tugas tidak valid. Pilih Telepon, WhatsApp, atau Email.",
    };
  }
  if (!due_at) {
    return { ok: false, error: "Tenggat waktu wajib diisi." };
  }

  const dueDate = new Date(due_at);
  if (isNaN(dueDate.getTime())) {
    return { ok: false, error: "Format tanggal tenggat tidak valid." };
  }
  if (dueDate < new Date()) {
    return { ok: false, error: "Tenggat waktu tidak boleh di masa lampau." };
  }

  // -------------------------------------------------------------------------
  // Insert via admin client (SUPABASE_SECRET_KEY — hanya di sisi server)
  // -------------------------------------------------------------------------
  try {
    const admin = createAdminClient();

    // Verifikasi owner_id valid
    const { error: ownerError } = await admin
      .from("sales_owners")
      .select("id")
      .eq("id", owner_id)
      .single();

    if (ownerError) {
      return { ok: false, error: "Sales owner tidak ditemukan." };
    }

    const { error: insertError } = await admin.from("crm_tasks").insert({
      customer_id,
      owner_id,
      type,
      status: "open",
      due_at: dueDate.toISOString(),
      note: note || null,
    });

    if (insertError) {
      return {
        ok: false,
        error: `Gagal menyimpan tugas: ${insertError.message}`,
      };
    }

    revalidatePath("/operasional");
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Kesalahan server tidak dikenal.";
    return { ok: false, error: `Kesalahan server: ${message}` };
  }
}
