"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Search,
} from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import type { CustomerListRow, CustomerSortKey } from "@/lib/data/customers";
import { SEGMENT_OPTIONS } from "@/lib/filters";
import { formatDateId, formatRupiahCompact } from "@/lib/format";

interface CustomerTableProps {
  rows: CustomerListRow[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  currentSort: CustomerSortKey;
  currentAsc: boolean;
  search: string;
  tier: string | null;
  segment: string | null;
  error?: string;
}

const COLUMNS: { key: CustomerSortKey; label: string }[] = [
  { key: "customer_name", label: "Nama" },
  { key: "city", label: "Kota" },
  { key: "branch_name", label: "Cabang" },
  { key: "tier", label: "Tier" },
  { key: "rfm_segment", label: "Segmen RFM" },
  { key: "revenue_12m", label: "Revenue 12 Bulan" },
  { key: "last_order_at", label: "Belanja Terakhir" },
];

const TIER_VALUES = SEGMENT_OPTIONS[1].values;
const SEGMENT_VALUES = SEGMENT_OPTIONS[0].values;

function segmentTone(segment: string): StatusTone {
  if (segment === "Champions") return "healthy";
  if (segment === "Loyal") return "opportunity";
  if (segment === "Potential") return "neutral";
  if (segment === "At Risk") return "warning";
  return "danger";
}

function SortIcon({
  column,
  currentSort,
  currentAsc,
}: {
  column: CustomerSortKey;
  currentSort: CustomerSortKey;
  currentAsc: boolean;
}) {
  if (column !== currentSort) {
    return <ArrowUpDown aria-hidden="true" className="h-3 w-3 opacity-40" />;
  }
  return currentAsc ? (
    <ArrowUp aria-hidden="true" className="h-3 w-3" />
  ) : (
    <ArrowDown aria-hidden="true" className="h-3 w-3" />
  );
}

const SELECT_CLASS =
  "rounded-control border border-border bg-surface px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-brand-accent/50";

export function CustomerTable({
  rows,
  totalCount,
  currentPage,
  pageSize,
  currentSort,
  currentAsc,
  search,
  tier,
  segment,
  error,
}: CustomerTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const navigate = useCallback(
    (overrides: Record<string, string | null>) => {
      const sp = new URLSearchParams(searchParams.toString());
      Object.entries(overrides).forEach(([key, value]) => {
        if (value === null || value === "") sp.delete(key);
        else sp.set(key, value);
      });
      router.push(`${pathname}?${sp.toString()}`);
    },
    [router, pathname, searchParams],
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  if (error) {
    return (
      <div className="flex items-start gap-3 rounded-card border border-status-danger-border bg-status-danger-bg p-4">
        <AlertCircle
          aria-hidden="true"
          className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
        />
        <div>
          <p className="text-sm font-semibold text-status-danger">
            Daftar pelanggan gagal dimuat
          </p>
          <p className="mt-1 text-xs text-ink">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <form
          className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-xs"
          onSubmit={(event) => {
            event.preventDefault();
            const value = new FormData(event.currentTarget)
              .get("q")
              ?.toString()
              .trim();
            navigate({ q: value || null, page: "1" });
          }}
        >
          <label htmlFor="customer-search" className="sr-only">
            Cari nama atau kota pelanggan
          </label>
          <div className="relative w-full">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            />
            <input
              key={search}
              id="customer-search"
              name="q"
              type="search"
              defaultValue={search}
              placeholder="Cari nama atau kota"
              className="w-full rounded-control border border-border bg-surface py-1.5 pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand-accent/50"
            />
          </div>
          <button
            type="submit"
            className="rounded-control border border-border px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent"
          >
            Cari
          </button>
        </form>

        <label htmlFor="customer-tier" className="sr-only">
          Filter tier
        </label>
        <select
          id="customer-tier"
          value={tier ?? ""}
          onChange={(event) =>
            navigate({ tier: event.target.value || null, page: "1" })
          }
          className={SELECT_CLASS}
        >
          <option value="">Semua tier</option>
          {TIER_VALUES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <label htmlFor="customer-segment" className="sr-only">
          Filter segmen RFM
        </label>
        <select
          id="customer-segment"
          value={segment ?? ""}
          onChange={(event) =>
            navigate({ segment: event.target.value || null, page: "1" })
          }
          className={SELECT_CLASS}
        >
          <option value="">Semua segmen</option>
          {SEGMENT_VALUES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-ink-muted">
        {totalCount.toLocaleString("id-ID")} pelanggan · halaman {currentPage} dari{" "}
        {totalPages}
      </p>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-control border border-border bg-surface-muted/40 px-4 py-10 text-center">
          <p className="text-sm font-medium text-ink">
            Tidak ada pelanggan yang cocok dengan pencarian atau filter ini.
          </p>
          <p className="text-xs text-ink-muted">
            Coba kata kunci lain atau hapus filter tier dan segmen.
          </p>
          <button
            type="button"
            onClick={() =>
              navigate({ q: null, tier: null, segment: null, page: "1" })
            }
            className="rounded-control border border-border px-3 py-1.5 text-xs font-semibold text-brand-accent transition-colors hover:border-brand-accent"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table
            className="w-full text-left text-xs"
            role="grid"
            aria-label="Daftar pelanggan"
          >
            <thead>
              <tr className="border-b border-border text-ink-muted">
                {COLUMNS.map((column) => (
                  <th key={column.key} className="whitespace-nowrap py-2.5 pr-3 font-semibold">
                    <button
                      type="button"
                      onClick={() =>
                        navigate({
                          sort: column.key,
                          asc: currentSort === column.key && currentAsc ? "0" : "1",
                          page: "1",
                        })
                      }
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      {column.label}
                      <SortIcon
                        column={column.key}
                        currentSort={currentSort}
                        currentAsc={currentAsc}
                      />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.customer_id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Lihat profil ${row.customer_name}`}
                  onClick={() => navigate({ customer: row.customer_id })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      navigate({ customer: row.customer_id });
                    }
                  }}
                  className="cursor-pointer border-b border-border/60 text-ink transition-colors hover:bg-surface-muted"
                >
                  <td className="whitespace-nowrap py-2.5 pr-3 font-medium">
                    {row.customer_name}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-3">{row.city}</td>
                  <td className="whitespace-nowrap py-2.5 pr-3">
                    {row.branch_name}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-3">{row.tier}</td>
                  <td className="whitespace-nowrap py-2.5 pr-3">
                    <StatusBadge
                      status={segmentTone(row.rfm_segment)}
                      label={row.rfm_segment}
                    />
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-3 tabular-nums">
                    {formatRupiahCompact(row.revenue_12m)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-3 tabular-nums">
                    {row.last_order_at
                      ? formatDateId(row.last_order_at)
                      : "Belum ada order"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => navigate({ page: String(currentPage - 1) })}
          className="rounded-control border border-border px-3 py-1.5 font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          Sebelumnya
        </button>
        <span className="tabular-nums text-ink-muted">
          Menampilkan{" "}
          {Math.min((currentPage - 1) * pageSize + 1, totalCount)}–
          {Math.min(currentPage * pageSize, totalCount)} dari {totalCount}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => navigate({ page: String(currentPage + 1) })}
          className="rounded-control border border-border px-3 py-1.5 font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
