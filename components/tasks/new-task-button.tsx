"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { CreateTaskForm } from "@/components/operational/create-task-form";
import type { TaskOption } from "@/lib/data/tasks";

interface NewTaskButtonProps {
  customers: TaskOption[];
}

const SELECT_CLASS =
  "rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-accent/50";

export function NewTaskButton({ customers }: NewTaskButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const selected = customers.find((customer) => customer.id === customerId);

  function close() {
    setOpen(false);
    setCustomerId("");
    // createTask hanya revalidate /operasional, jadi daftar /tugas dimuat ulang di sini.
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-control bg-brand-accent px-4 py-2 text-xs font-semibold text-surface transition-colors hover:bg-brand-accent-hover"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        Tugas baru
      </button>

      {open && !selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih pelanggan untuk tugas baru"
          className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-sm rounded-card border border-border bg-surface p-5 shadow-card">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-ink">Tugas baru</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Pilih pelanggan yang akan ditindaklanjuti.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Tutup"
                className="rounded-control p-1 text-ink-muted transition-colors hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            <label
              htmlFor="new-task-customer"
              className="mb-1.5 block text-xs font-medium text-ink-muted"
            >
              Pelanggan
            </label>
            <select
              id="new-task-customer"
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className={`${SELECT_CLASS} w-full`}
            >
              <option value="">— Pilih pelanggan —</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={close}
                className="rounded-control border border-border px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-accent hover:text-brand-accent"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {selected && (
        <CreateTaskForm
          customerId={selected.id}
          customerName={selected.name}
          onClose={close}
        />
      )}
    </>
  );
}
