import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface BranchOption {
  name: string;
  city: string;
  regionName: string;
}

export interface FilterOptions {
  regions: string[];
  branches: BranchOption[];
  channels: string[];
}

export async function getFilterOptions(): Promise<FilterOptions> {
  await connection();

  try {
    const supabase = await createClient();

    const [regionsRes, branchesRes, channelsRes] = await Promise.all([
      supabase.from("regions").select("name").order("name", { ascending: true }),
      supabase
        .from("branches")
        .select("name, city, regions(name)")
        .order("name", { ascending: true }),
      supabase.from("channels").select("name").order("name", { ascending: true }),
    ]);

    const regions = (regionsRes.data ?? []).map((r) => String(r.name));
    const branches: BranchOption[] = (branchesRes.data ?? []).map((b) => {
      const reg = b.regions as { name?: string } | { name?: string }[] | null;
      const regionName = Array.isArray(reg)
        ? String(reg[0]?.name ?? "")
        : String(reg?.name ?? "");
      return {
        name: String(b.name),
        city: String(b.city),
        regionName,
      };
    });
    const channels = (channelsRes.data ?? []).map((c) => String(c.name));

    return { regions, branches, channels };
  } catch {
    return { regions: [], branches: [], channels: [] };
  }
}
