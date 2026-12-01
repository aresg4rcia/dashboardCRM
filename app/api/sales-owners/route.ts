import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/sales-owners
 * Mengembalikan daftar nama sales owner untuk dropdown form tugas.
 * Memakai publishable key (RLS SELECT-only), tidak memakai secret key.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("sales_owners")
      .select("id, name")
      .order("name");

    if (error) {
      return NextResponse.json([], { status: 500 });
    }

    return NextResponse.json(data ?? []);
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
