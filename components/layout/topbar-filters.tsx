"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { FilterOptions } from "@/lib/data/filters";
import {
  SEGMENT_OPTIONS,
  type PeriodPreset,
} from "@/lib/filters";

export interface TopbarFiltersProps {
  options: FilterOptions;
}

const PERIOD_SEGMENTS = [
  { value: "7d", label: "7H", title: "7 hari terakhir" },
  { value: "30d", label: "30H", title: "30 hari terakhir" },
  { value: "90d", label: "90H", title: "90 hari terakhir" },
  { value: "ytd", label: "1T", title: "Tahun berjalan" },
] as const;

const SELECT_CLASS =
  "h-9 w-full rounded-control border border-border bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:border-brand-accent focus-visible:border-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

export function TopbarFilters({ options }: TopbarFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const preset = (searchParams.get("preset") as PeriodPreset | null) ?? "30d";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const region = searchParams.get("region") ?? "";
  const branch = searchParams.get("branch") ?? "";
  const segment = searchParams.get("segment") ?? "";
  const channel = searchParams.get("channel") ?? "";

  const activeFilterCount =
    (preset === "custom" ? 1 : 0) +
    (region ? 1 : 0) +
    (branch ? 1 : 0) +
    (segment ? 1 : 0) +
    (channel ? 1 : 0);

  const availableBranches = region
    ? options.branches.filter((b) => b.regionName === region)
    : options.branches;

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onPointerDown(e: MouseEvent) {
      if (
        window.innerWidth >= 768 &&
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (val && val.length > 0) {
        next.set(key, val);
      } else {
        next.delete(key);
      }
    }
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handlePresetChange(nextPreset: string) {
    if (nextPreset === "custom") {
      const today = new Date();
      const dTo = today.toISOString().slice(0, 10);
      const dFromObj = new Date(today);
      dFromObj.setDate(dFromObj.getDate() - 29);
      const dFrom = dFromObj.toISOString().slice(0, 10);
      updateParams({
        preset: "custom",
        from: from || dFrom,
        to: to || dTo,
      });
    } else {
      updateParams({
        preset: nextPreset === "30d" ? null : nextPreset,
        from: null,
        to: null,
      });
    }
  }

  function handleRegionChange(nextRegion: string) {
    updateParams({
      region: nextRegion || null,
      branch: null,
    });
  }

  function handleBranchChange(nextBranch: string) {
    if (!nextBranch) {
      updateParams({ branch: null });
      return;
    }
    const matched = options.branches.find((b) => b.name === nextBranch);
    updateParams({
      region: region || matched?.regionName || null,
      branch: nextBranch,
    });
  }

  function handleResetAll() {
    router.push(pathname);
    setOpen(false);
  }

  const renderFilterFields = () => (
    <div className="space-y-3">
      {/* Wilayah */}
      <div className="flex flex-col gap-1">
        <label htmlFor="filter-region" className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
          Wilayah
        </label>
        <select
          id="filter-region"
          aria-label="Filter wilayah"
          value={region}
          onChange={(e) => handleRegionChange(e.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Semua Wilayah</option>
          {options.regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Cabang */}
      <div className="flex flex-col gap-1">
        <label htmlFor="filter-branch" className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
          Cabang
        </label>
        <select
          id="filter-branch"
          aria-label="Filter cabang"
          value={branch}
          onChange={(e) => handleBranchChange(e.target.value)}
          disabled={availableBranches.length === 0}
          className={`${SELECT_CLASS} disabled:opacity-50`}
        >
          <option value="">
            {region ? `Semua Cabang (${region})` : "Semua Cabang"}
          </option>
          {availableBranches.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Segmen / Tier */}
      <div className="flex flex-col gap-1">
        <label htmlFor="filter-segment" className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
          Segmen / Tier
        </label>
        <select
          id="filter-segment"
          aria-label="Filter segmen"
          value={segment}
          onChange={(e) => updateParams({ segment: e.target.value || null })}
          className={SELECT_CLASS}
        >
          <option value="">Semua Segmen</option>
          {SEGMENT_OPTIONS.map((grp) => (
            <optgroup key={grp.group} label={grp.group}>
              {grp.values.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Kanal */}
      <div className="flex flex-col gap-1">
        <label htmlFor="filter-channel" className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
          Kanal
        </label>
        <select
          id="filter-channel"
          aria-label="Filter kanal"
          value={channel}
          onChange={(e) => updateParams({ channel: e.target.value || null })}
          className={SELECT_CLASS}
        >
          <option value="">Semua Kanal</option>
          {options.channels.map((ch) => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>
      </div>

      {/* Rentang Kustom opsional */}
      <div className="border-t border-border pt-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
            Rentang Kustom
          </span>
          {preset === "custom" ? (
            <button
              type="button"
              onClick={() => handlePresetChange("30d")}
              className="text-[11px] font-medium text-brand-accent hover:underline"
            >
              Pakai preset
            </button>
          ) : null}
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input
            type="date"
            aria-label="Tanggal mulai"
            value={from}
            onChange={(e) =>
              updateParams({
                preset: "custom",
                from: e.target.value || null,
                to: to || new Date().toISOString().slice(0, 10),
              })
            }
            className="h-8 rounded-control border border-border bg-surface px-2 text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          />
          <input
            type="date"
            aria-label="Tanggal akhir"
            value={to}
            onChange={(e) =>
              updateParams({
                preset: "custom",
                from: from || new Date().toISOString().slice(0, 10),
                to: e.target.value || null,
              })
            }
            className="h-8 rounded-control border border-border bg-surface px-2 text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div
      aria-label="Kontrol periode dan filter"
      className="flex flex-wrap items-center justify-end gap-2"
    >
      {/* Segmented Control Periode */}
      <SegmentedControl
        ariaLabel="Pilih periode data"
        options={PERIOD_SEGMENTS}
        value={preset === "custom" ? "30d" : preset}
        onChange={handlePresetChange}
      />

      {/* Satu tombol Filter -> Popover di desktop, Panel Geser di mobile */}
      <div ref={popoverRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="filter-popover-panel"
          className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 text-ink-2" />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-canvas tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Desktop Popover */}
        {open && (
          <div
            id="filter-popover-panel"
            role="dialog"
            aria-label="Filter wilayah, cabang, segmen, dan kanal"
            className="hidden md:block absolute right-0 top-10 z-50 w-80 rounded-card border border-border bg-surface-muted p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Filter Data</p>
              <button
                type="button"
                aria-label="Tutup popover filter"
                onClick={() => setOpen(false)}
                className="flex h-6 w-6 items-center justify-center rounded-control text-ink-3 hover:bg-surface-muted hover:text-ink"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>

            {renderFilterFields()}

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-medium text-ink-2 hover:text-ink"
              >
                Reset semua
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-control bg-ink px-3.5 py-1.5 text-xs font-medium text-canvas hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Panel Bawah (< 768px) */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panel filter dashboard"
          className="fixed inset-0 z-50 flex items-end md:hidden"
        >
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-brand-black/40"
          />
          <aside className="relative z-10 flex max-h-[85vh] w-full flex-col rounded-t-[16px] border-t border-border bg-surface-muted">
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-brand-accent" />
                <h2 className="text-sm font-semibold text-ink">Filter Data</h2>
              </div>
              <button
                type="button"
                aria-label="Tutup panel filter"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-control text-ink-2 hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">{renderFilterFields()}</div>

            <div className="flex items-center justify-between gap-2 border-t border-border p-4">
              <button
                type="button"
                onClick={handleResetAll}
                className="rounded-control border border-border px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                Reset semua
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-control bg-ink px-4 py-2 text-xs font-medium text-canvas hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
              >
                Terapkan Filter
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
