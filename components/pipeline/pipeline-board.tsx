"use client";

import { useCallback, useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  GripVertical,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { moveLeadStage } from "@/app/pipeline/actions";
import {
  LEAD_STAGES,
  type LeadStage,
  type PipelineLead,
  type PipelineOption,
} from "@/lib/pipeline";
import { formatRupiahCompact } from "@/lib/format";

interface PipelineBoardProps {
  leads: PipelineLead[];
  channels: PipelineOption[];
  owners: PipelineOption[];
  channel: string | null;
  owner: string | null;
}

const VISIBLE_LIMIT = 30;

const SELECT_CLASS =
  "rounded-control border border-border bg-surface px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-brand-accent/50";

export function PipelineBoard({
  leads,
  channels,
  owners,
  channel,
  owner,
}: PipelineBoardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const staleOnly = searchParams.get("stale") === "1";
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [expanded, setExpanded] = useState<LeadStage[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<LeadStage | null>(null);

  const [visibleLeads, applyStage] = useOptimistic(
    leads,
    (current: PipelineLead[], update: { id: string; stage: LeadStage }) =>
      current.map((lead) =>
        lead.id === update.id
          ? {
              ...lead,
              stage: update.stage,
              is_stagnant: false,
            }
          : lead
      )
  );

  const displayedLeads = staleOnly
    ? visibleLeads.filter((lead) => lead.is_stagnant)
    : visibleLeads;

  const navigate = useCallback(
    (overrides: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(overrides).forEach(([key, value]) => {
        if (!value) params.delete(key);
        else params.set(key, value);
      });
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  const handleMove = useCallback(
    (leadId: string, nextStage: LeadStage) => {
      const lead = visibleLeads.find((item) => item.id === leadId);
      if (!lead || lead.stage === nextStage) return;

      startTransition(async () => {
        applyStage({ id: leadId, stage: nextStage });
        const result = await moveLeadStage(leadId, nextStage);
        setNotice(
          result.ok
            ? { ok: true, message: `Lead dipindah ke tahap ${nextStage}.` }
            : {
                ok: false,
                message: result.error ?? "Gagal memindahkan lead.",
              }
        );
      });
    },
    [visibleLeads, applyStage]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="pipeline-channel" className="sr-only">
          Filter kanal
        </label>
        <select
          id="pipeline-channel"
          value={channel ?? ""}
          onChange={(event) => navigate({ channel: event.target.value || null })}
          className={SELECT_CLASS}
        >
          <option value="">Semua kanal</option>
          {channels.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>

        <label htmlFor="pipeline-owner" className="sr-only">
          Filter sales owner
        </label>
        <select
          id="pipeline-owner"
          value={owner ?? ""}
          onChange={(event) => navigate({ owner: event.target.value || null })}
          className={SELECT_CLASS}
        >
          <option value="">Semua sales owner</option>
          {owners.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        {staleOnly && (
          <button
            type="button"
            onClick={() => navigate({ stale: null })}
            className="inline-flex items-center gap-1.5 rounded-control border border-status-warning-border bg-status-warning-bg px-2.5 py-1.5 text-xs font-semibold text-status-warning"
          >
            Stagnan &gt; 7 hari
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}

        <span className="text-xs text-ink-muted">
          {displayedLeads.length.toLocaleString("id-ID")} lead · seret kartu
          atau pakai menu &quot;Pindah ke...&quot;
        </span>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-control border px-3 py-2 text-xs ${
            notice.ok
              ? "border-status-healthy-border bg-status-healthy-bg text-status-healthy"
              : "border-status-danger-border bg-status-danger-bg text-status-danger"
          }`}
        >
          {notice.ok ? (
            <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span className="flex-1">{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Tutup notifikasi"
            className="shrink-0 rounded-control p-0.5 hover:opacity-70"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {displayedLeads.length === 0 ? (
        <div className="rounded-control border border-border bg-surface-muted/40 px-4 py-10 text-center">
          <p className="text-sm font-medium text-ink">
            Tidak ada lead untuk filter ini.
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {staleOnly
              ? "Coba hapus filter stagnan atau pilih kanal dan sales owner lain."
              : "Coba pilih kanal atau sales owner lain."}
          </p>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {LEAD_STAGES.map((stage) => {
            const items = displayedLeads.filter((lead) => lead.stage === stage);
            const totalValue = items.reduce((sum, lead) => sum + lead.value, 0);
            const isExpanded = expanded.includes(stage);
            const shown = isExpanded ? items : items.slice(0, VISIBLE_LIMIT);

            return (
              <section
                key={stage}
                aria-label={`Tahap ${stage}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDropTarget(stage);
                }}
                onDragLeave={(event) => {
                  if (
                    !event.currentTarget.contains(
                      event.relatedTarget as Node | null
                    )
                  ) {
                    setDropTarget(null);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDropTarget(null);
                  const leadId = event.dataTransfer.getData("text/plain");
                  if (leadId) handleMove(leadId, stage);
                }}
                className={`flex w-[260px] shrink-0 flex-col rounded-card border bg-panel p-2.5 ${
                  dropTarget === stage ? "border-ink" : "border-border"
                }`}
              >
                <div className="mb-2 border-b border-border pb-2">
                  <h2 className="text-xs font-bold text-ink">{stage}</h2>
                  <p className="mt-0.5 text-[11px] tabular-nums text-ink-muted">
                    {items.length.toLocaleString("id-ID")} lead ·{" "}
                    {formatRupiahCompact(totalValue)}
                  </p>
                </div>

                <div className="flex flex-1 flex-col gap-2">
                  {shown.length === 0 ? (
                    <p className="rounded-control border border-dashed border-border px-3 py-6 text-center text-[11px] text-ink-muted">
                      Belum ada lead di tahap ini.
                    </p>
                  ) : (
                    shown.map((lead) => (
                      <article
                        key={lead.id}
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.setData("text/plain", lead.id);
                          event.dataTransfer.effectAllowed = "move";
                          setDraggingId(lead.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDropTarget(null);
                        }}
                        aria-label={`Lead dari ${lead.channel_name} senilai ${formatRupiahCompact(lead.value)}`}
                        className={`rounded-control border border-border bg-surface p-3 ${
                          draggingId === lead.id ? "opacity-60" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-bold tabular-nums text-ink">
                            {formatRupiahCompact(lead.value)}
                          </span>
                          <GripVertical
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                          />
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-2">
                            {lead.channel_name}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-ink-2">
                          {lead.owner_name}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-border pt-2">
                          <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-ink-muted">
                            <Clock3
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0"
                            />
                            {lead.age_days} hari
                          </span>
                          {lead.is_stagnant && (
                            <StatusBadge status="warning" label="Stagnan" />
                          )}
                        </div>
                        <details className="mt-2">
                          <summary className="cursor-pointer list-none text-[11px] font-semibold text-brand-accent">
                            Pindah ke...
                          </summary>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {LEAD_STAGES.filter(
                              (target) => target !== lead.stage
                            ).map((target) => (
                              <button
                                key={target}
                                type="button"
                                disabled={isPending}
                                onClick={() => handleMove(lead.id, target)}
                                className="rounded-control border border-border px-2 py-1 text-[11px] font-medium text-ink transition-colors hover:border-brand-accent hover:text-brand-accent disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {target}
                              </button>
                            ))}
                          </div>
                        </details>
                      </article>
                    ))
                  )}

                  {items.length > VISIBLE_LIMIT && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((prev) =>
                          prev.includes(stage)
                            ? prev.filter((item) => item !== stage)
                            : [...prev, stage]
                        )
                      }
                      className="rounded-control border border-border py-1.5 text-[11px] font-semibold text-brand-accent transition-colors hover:border-brand-accent"
                    >
                      {isExpanded
                        ? `Tampilkan ${VISIBLE_LIMIT} teratas`
                        : `Lihat semua (${items.length.toLocaleString("id-ID")})`}
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
