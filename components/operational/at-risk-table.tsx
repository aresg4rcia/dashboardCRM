"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  ClipboardList,
  AlertCircle,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateTaskForm } from "@/components/operational/create-task-form";
import type { AtRiskCustomerRow } from "@/lib/data/operational";
import { formatRupiahCompact, formatDateId } from "@/lib/format";

interface AtRiskTableProps {
  rows: AtRiskCustomerRow[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  currentSort: string;
  currentAsc: boolean;
  error?: string;
}

type SortKey = "risk_score" | "revenue_12m" | "last_order_at";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return (name.slice(0, 2) || "?").toUpperCase();
}

function getRiskStatus(score: number) {
  if (score >= 70)
    return { tone: "danger" as const, label: `Tinggi (${score})` };
  if (score >= 45)
    return { tone: "warning" as const, label: `Sedang (${score})` };
  return { tone: "healthy" as const, label: `Rendah (${score})` };
}

function SortIcon({
  col,
  currentSort,
  currentAsc,
}: {
  col: SortKey;
  currentSort: string;
  currentAsc: boolean;
}) {
  if (currentSort !== col)
    return <ArrowUpDown aria-hidden="true" className="h-3 w-3 opacity-40" />;
  return currentAsc ? (
    <ArrowUp aria-hidden="true" className="h-3 w-3" />
  ) : (
    <ArrowDown aria-hidden="true" className="h-3 w-3" />
  );
}

function exportCsv(rows: AtRiskCustomerRow[]) {
  const header = [
    "Nama",
    "Tier",
    "Segmen RFM",
    "Wilayah",
    "Cabang",
    "Sales Owner",
    "Transaksi Terakhir",
    "Revenue 12 Bln",
    "CLV",
    "Skor Risiko",
    "Topik Keluhan NPS",
  ].join(",");

  const esc = (s: string | null | undefined) =>
    `"${String(s ?? "").replace(/"/g, '""')}"`;

  const lines = rows.map((r) =>
    [
      esc(r.customer_name),
      esc(r.tier),
      esc(r.rfm_segment),
      esc(r.region_name),
      esc(r.branch_name),
      esc(r.sales_owner_name),
      r.last_order_at ? formatDateId(r.last_order_at) : "-",
      r.revenue_12m,
      r.clv,
      r.risk_score,
      esc(r.nps_topic),
    ].join(",")
  );

  const blob = new Blob([header + "\n" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pelanggan-at-risk-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AtRiskTable({
  rows,
  totalCount,
  currentPage,
  pageSize,
  currentSort,
  currentAsc,
  error,
}: AtRiskTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [taskTarget, setTaskTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // -------------------------------------------------------------------------
  // Navigasi sort & paginasi via URL
  // -------------------------------------------------------------------------
  const navigate = useCallback(
    (overrides: Record<string, string>) => {
      const sp = new URLSearchParams(searchParams.toString());
      Object.entries(overrides).forEach(([k, v]) => sp.set(k, v));
      router.push(`${pathname}?${sp.toString()}`);
    },
    [router, pathname, searchParams]
  );

  function handleSort(key: SortKey) {
    if (key === currentSort) {
      navigate({ sort: key, asc: currentAsc ? "0" : "1", page: "1" });
    } else {
      navigate({ sort: key, asc: "0", page: "1" });
    }
  }

  function handlePage(page: number) {
    navigate({ page: String(page) });
  }

  // -------------------------------------------------------------------------
  // Seleksi baris
  // -------------------------------------------------------------------------
  function toggleAll() {
    if (selected.size === rows.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(rows.map((r) => r.customer_id)));
    }
  }

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const selectedRows = rows.filter((r) => selected.has(r.customer_id));

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  if (error) {
    return (
      <div className="flex items-start gap-3 rounded-card border border-status-danger-border bg-status-danger-bg p-4">
        <AlertCircle
          aria-hidden="true"
          className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
        />
        <div>
          <p className="text-sm font-semibold text-status-danger">
            Tabel gagal dimuat
          </p>
          <p className="mt-1 text-xs text-ink">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          {totalCount.toLocaleString("id-ID")} pelanggan At Risk
          {selected.size > 0 && (
            <span className="ml-2 font-semibold text-brand-accent">
              · {selected.size.toLocaleString("id-ID")} dipilih
            </span>
          )}
        </p>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (selectedRows.length === 1 && selectedRows[0]) {
                    setTaskTarget({
                      id: selectedRows[0].customer_id,
                      name: selectedRows[0].customer_name,
                    });
                  } else if (selectedRows.length > 1) {
                    // Jika banyak baris terpilih, pakai yang pertama
                    const first = selectedRows[0];
                    if (first) {
                      setTaskTarget({
                        id: first.customer_id,
                        name: `${first.customer_name} +${selectedRows.length - 1} lainnya`,
                      });
                    }
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-control border border-border px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent"
              >
                <ClipboardList aria-hidden="true" className="h-3.5 w-3.5" />
                Buat Tugas
              </button>
              <button
                type="button"
                onClick={() => exportCsv(selectedRows)}
                className="inline-flex items-center gap-1.5 rounded-control border border-border px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent"
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                Ekspor CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabel */}
      {rows.length === 0 ? (
        <EmptyState
          title="Tidak ada pelanggan At Risk yang cocok dengan filter ini"
          hint="Reset filter wilayah, cabang, segmen, atau kanal untuk melihat daftar lengkap."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]" role="grid" aria-label="Daftar pelanggan At Risk">
            <thead>
              <tr className="h-11 border-b border-border text-xs font-semibold uppercase tracking-wider text-ink-3">
                <th className="py-2 pr-3">
                  <Checkbox
                    aria-label="Pilih semua baris"
                    checked={selected.size === rows.length && rows.length > 0}
                    onChange={toggleAll}
                  />
                </th>
                <th className="py-2 pr-4">Pelanggan</th>
                <th className="py-2 pr-4">Tier / Segmen</th>
                <th className="py-2 pr-4">Cabang</th>
                <th className="py-2 pr-4">Sales Owner</th>
                <th className="py-2 pr-4">
                  <button
                    type="button"
                    onClick={() => handleSort("last_order_at")}
                    className="inline-flex items-center gap-1 uppercase hover:text-ink"
                  >
                    Transaksi Terakhir
                    <SortIcon
                      col="last_order_at"
                      currentSort={currentSort}
                      currentAsc={currentAsc}
                    />
                  </button>
                </th>
                <th className="py-2 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("revenue_12m")}
                    className="inline-flex items-center gap-1 uppercase hover:text-ink"
                  >
                    Revenue 12 Bln
                    <SortIcon
                      col="revenue_12m"
                      currentSort={currentSort}
                      currentAsc={currentAsc}
                    />
                  </button>
                </th>
                <th className="py-2 pr-4 text-right">CLV</th>
                <th className="py-2 pr-4">Keluhan NPS</th>
                <th className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort("risk_score")}
                    className="inline-flex items-center gap-1 uppercase hover:text-ink"
                  >
                    Risiko
                    <SortIcon
                      col="risk_score"
                      currentSort={currentSort}
                      currentAsc={currentAsc}
                    />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => {
                const risk = getRiskStatus(row.risk_score);
                const isChecked = selected.has(row.customer_id);
                return (
                  <tr
                    key={row.customer_id}
                    className={`h-11 cursor-pointer transition-colors hover:bg-surface-muted ${
                      isChecked ? "bg-surface-active" : ""
                    }`}
                    onClick={() => toggleRow(row.customer_id)}
                  >
                    <td className="py-2 pr-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={`Pilih ${row.customer_name}`}
                        checked={isChecked}
                        onChange={() => toggleRow(row.customer_id)}
                      />
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-active text-[11px] font-semibold text-ink-2"
                        >
                          {getInitials(row.customer_name)}
                        </span>
                        <span className="font-medium text-ink whitespace-nowrap">
                          {row.customer_name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-xs">
                      <span className="font-medium text-ink">{row.tier}</span>
                      {row.rfm_segment && (
                        <>
                          <span className="mx-1 text-ink-3">&middot;</span>
                          <span className="text-ink-2">{row.rfm_segment}</span>
                        </>
                      )}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-xs text-ink-2">
                      <span className="text-ink">{row.branch_name}</span>
                      {row.region_name !== row.branch_name && (
                        <span className="ml-1 text-ink-3">
                          ({row.region_name})
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-xs text-ink-2">
                      {row.sales_owner_name ?? <span className="text-ink-3">&ndash;</span>}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-xs tabular-nums text-ink-2">
                      {row.last_order_at
                        ? formatDateId(row.last_order_at)
                        : "–"}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-right text-xs tabular-nums font-semibold text-ink">
                      {formatRupiahCompact(row.revenue_12m)}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-right text-xs tabular-nums text-ink-2">
                      {formatRupiahCompact(row.clv)}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-xs text-ink-2">
                      {row.nps_topic ?? <span className="text-ink-3">&ndash;</span>}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <StatusBadge status={risk.tone} label={risk.label} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginasi */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-3">
          <p className="text-xs text-ink-muted">
            Halaman {currentPage} dari {totalPages.toLocaleString("id-ID")}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handlePage(currentPage - 1)}
              className="rounded-control border border-border px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent disabled:pointer-events-none disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => handlePage(currentPage + 1)}
              className="rounded-control border border-border px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent disabled:pointer-events-none disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      {/* Modal Buat Tugas */}
      {taskTarget && (
        <CreateTaskForm
          customerId={taskTarget.id}
          customerName={taskTarget.name}
          onClose={() => setTaskTarget(null)}
        />
      )}
    </div>
  );
}
