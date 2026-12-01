"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  ShoppingBag,
  X,
} from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { CreateTaskForm } from "@/components/operational/create-task-form";
import type { CustomerProfile } from "@/lib/data/customers";
import { formatDateId, formatRupiahCompact } from "@/lib/format";

interface CustomerPanelProps {
  profile: CustomerProfile;
}

function segmentTone(segment: string): StatusTone {
  if (segment === "Champions") return "healthy";
  if (segment === "Loyal") return "opportunity";
  if (segment === "Potential") return "neutral";
  if (segment === "At Risk") return "warning";
  return "danger";
}

function riskStatus(score: number): { tone: StatusTone; label: string } {
  if (score >= 70) return { tone: "danger", label: `Risiko Tinggi (${score})` };
  if (score >= 45) return { tone: "warning", label: `Risiko Sedang (${score})` };
  return { tone: "healthy", label: `Risiko Rendah (${score})` };
}

function npsStatus(score: number): { tone: StatusTone; label: string } {
  if (score >= 9) return { tone: "healthy", label: `Promotor (${score})` };
  if (score >= 7) return { tone: "opportunity", label: `Pasif (${score})` };
  return { tone: "danger", label: `Detraktor (${score})` };
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-control border border-border bg-surface-muted/40 px-3 py-2 text-xs text-ink-muted">
      {children}
    </p>
  );
}

export function CustomerPanel({ profile }: CustomerPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [taskOpen, setTaskOpen] = useState(false);

  function closePanel() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("customer");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  const risk = riskStatus(profile.risk_score);
  const lastNps = profile.latest_nps;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={closePanel}
        className="fixed inset-0 z-40 bg-ink/30"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Profil pelanggan ${profile.name}`}
        className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-border bg-surface shadow-card"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Profil Pelanggan
            </p>
            <h2 className="mt-0.5 truncate text-lg font-bold text-ink">
              {profile.name}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {profile.tier} · Bergabung {formatDateId(profile.joined_at)}
            </p>
          </div>
          <button
            type="button"
            onClick={closePanel}
            aria-label="Tutup profil pelanggan"
            className="shrink-0 rounded-control p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <section className="space-y-2">
            <h3 className="text-xs font-bold text-ink">Identitas</h3>
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                status={segmentTone(profile.rfm_segment)}
                label={`Segmen ${profile.rfm_segment}`}
              />
              <StatusBadge status={risk.tone} label={risk.label} />
            </div>
            <dl className="space-y-1.5 text-xs text-ink">
              <div className="flex items-center gap-2">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <dt className="sr-only">Kota dan cabang</dt>
                <dd>
                  {profile.city ?? "-"} · Cabang {profile.branch_name}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <dt className="sr-only">Email</dt>
                <dd className="break-all">{profile.email ?? "Tidak ada email"}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Phone aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <dt className="sr-only">Telepon</dt>
                <dd>{profile.phone ?? "Tidak ada nomor telepon"}</dd>
              </div>
            </dl>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold text-ink">Ringkasan Belanja</h3>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-control border border-border bg-surface-muted/40 p-2.5">
                <p className="text-[11px] text-ink-muted">Total belanja</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-ink">
                  {formatRupiahCompact(profile.total_spend)}
                </p>
              </div>
              <div className="rounded-control border border-border bg-surface-muted/40 p-2.5">
                <p className="text-[11px] text-ink-muted">Jumlah order</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-ink">
                  {profile.order_count.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-control border border-border bg-surface-muted/40 p-2.5">
                <p className="text-[11px] text-ink-muted">Belanja terakhir</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-ink">
                  {profile.last_order_at
                    ? formatRupiahCompact(profile.last_order_amount ?? 0)
                    : "–"}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  {profile.last_order_at
                    ? formatDateId(profile.last_order_at)
                    : "Belum ada order"}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold text-ink">10 Order Terakhir</h3>
            {profile.recent_orders.length === 0 ? (
              <EmptyNote>Belum ada order tercatat.</EmptyNote>
            ) : (
              <ul className="divide-y divide-border rounded-control border border-border">
                {profile.recent_orders.map((order) => (
                  <li
                    key={order.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 text-ink-muted">
                      <ShoppingBag
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0"
                      />
                      {formatDateId(order.ordered_at)}
                    </span>
                    <span className="font-semibold tabular-nums text-ink">
                      {formatRupiahCompact(order.total_amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold text-ink">NPS Terakhir</h3>
            {lastNps ? (
              <div className="rounded-control border border-border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    status={npsStatus(lastNps.score).tone}
                    label={npsStatus(lastNps.score).label}
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <MessageSquareText
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    Topik {lastNps.topic}
                  </span>
                </div>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  Dikirim {formatDateId(lastNps.responded_at)}
                </p>
              </div>
            ) : (
              <EmptyNote>Belum ada respons NPS.</EmptyNote>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold text-ink">Tugas CRM Terkait</h3>
            {profile.tasks.length === 0 ? (
              <EmptyNote>Belum ada tugas untuk pelanggan ini.</EmptyNote>
            ) : (
              <ul className="divide-y divide-border rounded-control border border-border">
                {profile.tasks.map((task) => (
                  <li key={task.id} className="px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                        <ClipboardList
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                        />
                        {task.type}
                      </span>
                      <StatusBadge
                        status={task.status === "done" ? "healthy" : "warning"}
                        label={task.status === "done" ? "Selesai" : "Terbuka"}
                      />
                    </div>
                    <p className="mt-1 text-ink-muted">
                      {task.due_at
                        ? `Tenggat ${formatDateId(task.due_at)}`
                        : "Tanpa tenggat"}
                      {task.note ? ` · ${task.note}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={() => setTaskOpen(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-control bg-brand-accent px-4 py-2.5 text-xs font-semibold text-surface transition-colors hover:bg-brand-accent-hover"
          >
            <ClipboardList aria-hidden="true" className="h-4 w-4" />
            Buat tugas
          </button>
        </div>
      </aside>

      {taskOpen && (
        <CreateTaskForm
          customerId={profile.id}
          customerName={profile.name}
          onClose={() => {
            setTaskOpen(false);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
