"use client";

import { RotateCcw, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PERIOD_PRESET_LABELS, type PeriodPreset } from "@/lib/filters";
import { formatDateId } from "@/lib/format";

interface FilterChip {
  key: string;
  label: string;
  clearKeys: string[];
}

export function ActiveFilterChips() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const preset = searchParams.get("preset") as PeriodPreset | null;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const region = searchParams.get("region");
  const branch = searchParams.get("branch");
  const segment = searchParams.get("segment");
  const channel = searchParams.get("channel");

  const chips: FilterChip[] = [];

  if (preset && preset !== "30d") {
    const label =
      preset === "custom" && from && to
        ? `Periode: ${formatDateId(from)} – ${formatDateId(to)}`
        : `Periode: ${PERIOD_PRESET_LABELS[preset] ?? preset}`;
    chips.push({ key: "preset", label, clearKeys: ["preset", "from", "to"] });
  }
  if (region) {
    chips.push({
      key: "region",
      label: `Wilayah: ${region}`,
      clearKeys: ["region", "branch"],
    });
  }
  if (branch) {
    chips.push({
      key: "branch",
      label: `Cabang: ${branch}`,
      clearKeys: ["branch"],
    });
  }
  if (segment) {
    chips.push({
      key: "segment",
      label: `Segmen: ${segment}`,
      clearKeys: ["segment"],
    });
  }
  if (channel) {
    chips.push({
      key: "channel",
      label: `Kanal: ${channel}`,
      clearKeys: ["channel"],
    });
  }

  if (chips.length === 0) {
    return null;
  }

  function removeKeys(keys: string[]) {
    const next = new URLSearchParams(searchParams.toString());
    for (const k of keys) {
      next.delete(k);
    }
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function resetAll() {
    router.push(pathname);
  }

  return (
    <div
      aria-label="Filter aktif"
      className="col-span-12 order-1 flex flex-wrap items-center gap-2"
    >
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => removeKeys(chip.clearKeys)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-brand-accent hover:text-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <span>{chip.label}</span>
          <X aria-hidden="true" className="h-3.5 w-3.5 text-ink-3" />
        </button>
      ))}

      <button
        type="button"
        onClick={resetAll}
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-accent transition-colors hover:bg-accent-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
      >
        <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Reset semua</span>
      </button>
    </div>
  );
}
