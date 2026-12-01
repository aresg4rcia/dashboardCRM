import { connection } from "next/server";
import { Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDateId } from "@/lib/format";

export async function LastUpdatedServer() {
  await connection();
  let label = "–";

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("orders")
      .select("ordered_at")
      .order("ordered_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const orderedAt = (data as { ordered_at?: string } | null)?.ordered_at;
    if (orderedAt) {
      label = formatDateId(orderedAt);
    }
  } catch {
    label = "–";
  }

  return (
    <div className="flex items-center gap-2.5 text-xs">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-accent"
      >
        <Clock className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 md:hidden lg:block">
        <p className="text-[11px] font-medium text-ink-muted">
          Terakhir diperbarui
        </p>
        <p className="truncate font-semibold text-ink tabular-nums">{label}</p>
      </div>
    </div>
  );
}
