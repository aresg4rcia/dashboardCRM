"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type { FilterOptions } from "@/lib/data/filters";
import {
  PERIOD_PRESET_LABELS,
  SEGMENT_OPTIONS,
  type PeriodPreset,
} from "@/lib/filters";

export interface TopbarFiltersProps {
  options: FilterOptions;
}

const SELECT_CLASS =
  "h-8 rounded-control border border-border bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:border-brand-accent focus-visible:border-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40";

export function TopbarFilters({ options }: TopbarFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const preset = (searchParams.get("preset") as PeriodPreset | null) ?? "30d";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const region = searchParams.get("region") ?? "";
  const branch = searchParams.get("branch") ?? "";
  const segment = searchParams.get("segment") ?? "";
  const channel = searchParams.get("channel") ?? "";

  const activeCount =
    (preset !== "30d" ? 1 : 0) +
    (region ? 1 : 0) +
    (branch ? 1 : 0) +
    (segment ? 1 : 0) +
    (channel ? 1 : 0);

  const availableBranches = region
    ? options.branches.filter((b) => b.regionName === region)
    : options.branches;

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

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
    setDrawerOpen(false);
  }

  const renderControls = (isMobileDrawer: boolean) => {
    const fieldClass = isMobileDrawer ? `${SELECT_CLASS} h-9 w-full` : SELECT_CLASS;
    const wrapperClass = isMobileDrawer ? "flex flex-col gap-1.5" : "";

    return (
      <>
        <div className={wrapperClass}>
          {isMobileDrawer && (
            <label htmlFor="mobile-filter-preset" className="text-xs font-medium text-ink-muted">
              Periode
            </label>
          )}
          <select
            id={isMobileDrawer ? "mobile-filter-preset" : undefined}
            aria-label="Filter periode"
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value)}
            className={fieldClass}
          >
            {(Object.keys(PERIOD_PRESET_LABELS) as PeriodPreset[]).map((key) => (
              <option key={key} value={key}>
                {PERIOD_PRESET_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        {preset === "custom" ? (
          <div className={isMobileDrawer ? "grid grid-cols-2 gap-2" : "flex items-center gap-1"}>
            <input
              type="date"
              aria-label="Tanggal mulai"
              value={from}
              onChange={(e) => updateParams({ from: e.target.value || null })}
              className={fieldClass}
            />
            {!isMobileDrawer && <span className="text-xs text-ink-muted">–</span>}
            <input
              type="date"
              aria-label="Tanggal akhir"
              value={to}
              onChange={(e) => updateParams({ to: e.target.value || null })}
              className={fieldClass}
            />
          </div>
        ) : null}

        <div className={wrapperClass}>
          {isMobileDrawer && (
            <label htmlFor="mobile-filter-region" className="text-xs font-medium text-ink-muted">
              Wilayah
            </label>
          )}
          <select
            id={isMobileDrawer ? "mobile-filter-region" : undefined}
            aria-label="Filter wilayah"
            value={region}
            onChange={(e) => handleRegionChange(e.target.value)}
            className={fieldClass}
          >
            <option value="">Semua Wilayah</option>
            {options.regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className={wrapperClass}>
          {isMobileDrawer && (
            <label htmlFor="mobile-filter-branch" className="text-xs font-medium text-ink-muted">
              Cabang
            </label>
          )}
          <select
            id={isMobileDrawer ? "mobile-filter-branch" : undefined}
            aria-label="Filter cabang"
            value={branch}
            onChange={(e) => handleBranchChange(e.target.value)}
            disabled={availableBranches.length === 0}
            className={`${fieldClass} disabled:opacity-50`}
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

        <div className={wrapperClass}>
          {isMobileDrawer && (
            <label htmlFor="mobile-filter-segment" className="text-xs font-medium text-ink-muted">
              Segmen / Tier
            </label>
          )}
          <select
            id={isMobileDrawer ? "mobile-filter-segment" : undefined}
            aria-label="Filter segmen"
            value={segment}
            onChange={(e) => updateParams({ segment: e.target.value || null })}
            className={fieldClass}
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

        <div className={wrapperClass}>
          {isMobileDrawer && (
            <label htmlFor="mobile-filter-channel" className="text-xs font-medium text-ink-muted">
              Kanal
            </label>
          )}
          <select
            id={isMobileDrawer ? "mobile-filter-channel" : undefined}
            aria-label="Filter kanal"
            value={channel}
            onChange={(e) => updateParams({ channel: e.target.value || null })}
            className={fieldClass}
          >
            <option value="">Semua Kanal</option>
            {options.channels.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>
      </>
    );
  };

  return (
    <>
      {/* Desktop & Tablet: filter inline */}
      <div
        aria-label="Filter global dashboard"
        className="hidden md:flex flex-wrap items-center justify-end gap-2"
      >
        {renderControls(false)}
      </div>

      {/* Mobile (< 768px): tombol buka panel geser filter */}
      <div className="flex md:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls="mobile-filter-drawer"
          className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 text-brand-accent" />
          <span>Filter</span>
          {activeCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-accent px-1 text-[10px] font-bold text-surface tabular-nums">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {/* Panel Geser Filter Mobile */}
      {drawerOpen && (
        <div
          id="mobile-filter-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Panel filter dashboard"
          className="fixed inset-0 z-50 flex justify-end md:hidden"
        >
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-brand-black/40"
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-l border-border bg-surface shadow-card">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-brand-accent" />
                <h2 className="text-sm font-semibold text-ink">Filter Dashboard</h2>
              </div>
              <button
                type="button"
                aria-label="Tutup panel filter"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {renderControls(true)}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border p-4">
              <button
                type="button"
                onClick={handleResetAll}
                className="rounded-control border border-border px-3 py-2 text-xs font-semibold text-ink hover:border-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                Reset semua
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-control bg-brand-accent px-4 py-2 text-xs font-semibold text-surface hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                Selesai
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
