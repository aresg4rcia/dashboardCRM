import { NextResponse, connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/customers/search?q=...
 * Pencarian nama pelanggan untuk command palette (publishable key, RLS SELECT).
 */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (raw.length < 2) return NextResponse.json([]);

  await connection();

  try {
    const escaped = raw.replace(/[\\%_]/g, (char) => `\\${char}`);
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("customers")
      .select("id,name")
      .ilike("name", `%${escaped}%`)
      .order("name")
      .limit(8);

    if (error) {
      return NextResponse.json([], { status: 500 });
    }
    return NextResponse.json(data ?? []);
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
