"use client";

import { useTransition, useRef, useState, useEffect } from "react";
import { X, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { createTask } from "@/app/operasional/actions";

interface CreateTaskFormProps {
  customerId: string;
  customerName: string;
  onClose: () => void;
}

const TASK_TYPES = ["Telepon", "WhatsApp", "Email"] as const;

function todayPlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function CreateTaskForm({
  customerId,
  customerName,
  onClose,
}: CreateTaskFormProps) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(
    null
  );
  const [owners, setOwners] = useState<{ id: string; name: string }[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const firstInputRef = useRef<HTMLSelectElement>(null);

  // Fokus ke input pertama saat form terbuka
  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  // Ambil daftar sales owner via fetch (client-side, data publik SELECT saja)
  useEffect(() => {
    fetch("/api/sales-owners")
      .then((r) => r.json())
      .then((d: unknown) => {
        if (Array.isArray(d)) {
          setOwners(d as { id: string; name: string }[]);
        }
      })
      .catch(() => setOwners([]));
  }, []);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("customer_id", customerId);

    startTransition(async () => {
      const res = await createTask(fd);
      setResult(res);
      if (res.ok) {
        formRef.current?.reset();
      }
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Buat tugas untuk ${customerName}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <div className="w-full max-w-sm rounded-card border border-border bg-surface p-6 shadow-card">
        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-ink">Buat Tugas</h2>
            <p className="mt-0.5 text-xs text-ink-muted">{customerName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="rounded-control p-1 text-ink-muted transition-colors hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {/* Sukses */}
        {result?.ok && (
          <div className="mb-4 flex items-center gap-2 rounded-control border border-status-healthy-border bg-status-healthy-bg px-3 py-2 text-xs text-status-healthy">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>Tugas berhasil disimpan.</span>
          </div>
        )}

        {/* Error */}
        {result && !result.ok && (
          <div className="mb-4 flex items-center gap-2 rounded-control border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-status-danger">
            <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>{result.error}</span>
          </div>
        )}

        <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Jenis */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="task-type"
              className="text-xs font-medium text-ink-muted"
            >
              Jenis Tugas
            </label>
            <select
              id="task-type"
              name="type"
              ref={firstInputRef}
              required
              className="rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-accent/50"
            >
              <option value="">— Pilih jenis —</option>
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Sales Owner */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="task-owner"
              className="text-xs font-medium text-ink-muted"
            >
              Sales Owner
            </label>
            <select
              id="task-owner"
              name="owner_id"
              required
              disabled={owners.length === 0}
              className="rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-accent/50 disabled:opacity-50"
            >
              <option value="">— Pilih owner —</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tenggat */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="task-due"
              className="text-xs font-medium text-ink-muted"
            >
              Tenggat Waktu
            </label>
            <input
              id="task-due"
              name="due_at"
              type="date"
              required
              min={todayPlusDays(0)}
              defaultValue={todayPlusDays(3)}
              className="rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-accent/50"
            />
          </div>

          {/* Catatan */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="task-note"
              className="text-xs font-medium text-ink-muted"
            >
              Catatan{" "}
              <span className="text-ink-muted/60">(opsional)</span>
            </label>
            <textarea
              id="task-note"
              name="note"
              rows={3}
              maxLength={500}
              placeholder="Topik yang akan dibahas, konteks, dll."
              className="resize-none rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none focus:ring-2 focus:ring-brand-accent/50"
            />
          </div>

          {/* Tombol */}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-control border border-border px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-control bg-brand-accent px-4 py-2 text-xs font-semibold text-surface transition-opacity hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-1 disabled:opacity-60"
            >
              {isPending && (
                <Loader2
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin"
                />
              )}
              {isPending ? "Menyimpan…" : "Simpan Tugas"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
