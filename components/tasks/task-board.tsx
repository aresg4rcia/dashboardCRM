"use client";

import { useCallback, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Mail,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { NewTaskButton } from "@/components/tasks/new-task-button";
import { setTaskStatus } from "@/app/tugas/actions";
import type { TaskOption, TaskRow } from "@/lib/data/tasks";
import { formatDateId } from "@/lib/format";

export type TaskGroupKey = "terlambat" | "hariIni" | "mendatang" | "selesai";

interface TaskBoardProps {
  tasks: TaskRow[];
  customers: TaskOption[];
  initialGroup: TaskGroupKey | null;
}

const GROUPS: { key: TaskGroupKey; label: string }[] = [
  { key: "terlambat", label: "Terlambat" },
  { key: "hariIni", label: "Hari ini" },
  { key: "mendatang", label: "Mendatang" },
  { key: "selesai", label: "Selesai (7 hari terakhir)" },
];

const TYPE_ICONS = {
  Telepon: Phone,
  WhatsApp: MessageCircle,
  Email: Mail,
} as const;

const dayMs = 86_400_000;

function startOfDay(value: Date): number {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

function relativeDue(task: TaskRow): string {
  if (!task.due_at) return "Tanpa tenggat";
  if (task.status === "done") return `Selesai · ${formatDateId(task.due_at)}`;

  const diff = Math.round(
    (startOfDay(new Date(task.due_at)) - startOfDay(new Date())) / dayMs
  );
  if (diff < 0) return `terlambat ${-diff} hari`;
  if (diff === 0) return "jatuh tempo hari ini";
  if (diff === 1) return "jatuh tempo besok";
  return `jatuh tempo dalam ${diff} hari`;
}

function TypeIcon({ type }: { type: string }) {
  const Icon =
    TYPE_ICONS[type as keyof typeof TYPE_ICONS] ?? ClipboardList;
  return <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />;
}

export function TaskBoard({
  tasks,
  customers,
  initialGroup,
}: TaskBoardProps) {
  const [isPending, startTransition] = useTransition();
  const [activeGroup, setActiveGroup] = useState<TaskGroupKey | null>(
    initialGroup
  );
  const [toggledIds, setToggledIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<{
    ok: boolean;
    message: string;
    undoId?: string;
  } | null>(null);

  const [visibleTasks, applyStatus] = useOptimistic(
    tasks,
    (current: TaskRow[], update: { id: string; status: "open" | "done" }) =>
      current.map((task) =>
        task.id === update.id ? { ...task, status: update.status } : task
      )
  );

  const toggleStatus = useCallback(
    (taskId: string, nextStatus: "open" | "done") => {
      const task = visibleTasks.find((item) => item.id === taskId);
      if (!task || task.status === nextStatus) return;

      startTransition(async () => {
        applyStatus({ id: taskId, status: nextStatus });
        setToggledIds((prev) =>
          nextStatus === "done"
            ? prev.includes(taskId)
              ? prev
              : [...prev, taskId]
            : prev.filter((id) => id !== taskId)
        );

        const result = await setTaskStatus(taskId, nextStatus);
        setNotice(
          result.ok
            ? {
                ok: true,
                message:
                  nextStatus === "done"
                    ? "Tugas ditandai selesai."
                    : "Tugas dibuka kembali.",
                undoId: nextStatus === "done" ? taskId : undefined,
              }
            : {
                ok: false,
                message: result.error ?? "Gagal memperbarui tugas.",
              }
        );
      });
    },
    [visibleTasks, applyStatus]
  );

  const today = startOfDay(new Date());
  const groups: Record<TaskGroupKey, TaskRow[]> = {
    terlambat: [],
    hariIni: [],
    mendatang: [],
    selesai: [],
  };

  visibleTasks.forEach((task) => {
    if (task.status === "done") {
      if (task.is_recent_done || toggledIds.includes(task.id)) {
        groups.selesai.push(task);
      }
      return;
    }
    if (!task.due_at) {
      groups.mendatang.push(task);
      return;
    }
    const due = startOfDay(new Date(task.due_at));
    if (due < today) groups.terlambat.push(task);
    else if (due === today) groups.hariIni.push(task);
    else groups.mendatang.push(task);
  });

  groups.terlambat.sort((a, b) => (a.due_at ?? "").localeCompare(b.due_at ?? ""));
  groups.hariIni.sort((a, b) => (a.due_at ?? "").localeCompare(b.due_at ?? ""));
  groups.mendatang.sort((a, b) => (a.due_at ?? "").localeCompare(b.due_at ?? ""));
  groups.selesai.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const shownGroups = activeGroup ? [activeGroup] : GROUPS.map((g) => g.key);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveGroup(null)}
          className={`rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeGroup === null
              ? "border-brand-accent bg-brand-accent-soft text-brand-accent"
              : "border-border text-ink-muted hover:border-brand-accent hover:text-brand-accent"
          }`}
        >
          Semua ({visibleTasks.length.toLocaleString("id-ID")})
        </button>
        {GROUPS.map((group) => (
          <button
            key={group.key}
            type="button"
            onClick={() => setActiveGroup(group.key)}
            className={`rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeGroup === group.key
                ? "border-brand-accent bg-brand-accent-soft text-brand-accent"
                : "border-border text-ink-muted hover:border-brand-accent hover:text-brand-accent"
            }`}
          >
            {group.label} ({groups[group.key].length.toLocaleString("id-ID")})
          </button>
        ))}
        <div className="ml-auto">
          <NewTaskButton customers={customers} />
        </div>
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
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
            />
          ) : (
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
            />
          )}
          <span className="flex-1">{notice.message}</span>
          {notice.undoId && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => toggleStatus(notice.undoId as string, "open")}
              className="shrink-0 font-semibold underline disabled:opacity-50"
            >
              Urungkan
            </button>
          )}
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

      {shownGroups.map((key) => {
        const meta = GROUPS.find((group) => group.key === key);
        const items = groups[key];
        return (
          <section key={key} className="flex flex-col gap-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
              {meta?.label} ({items.length})
            </h2>
            {items.length === 0 ? (
              <p className="rounded-control border border-border bg-canvas px-3 py-4 text-xs text-ink-2">
                Tidak ada tugas di grup ini.
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {items.map((task) => (
                  <li
                    key={task.id}
                    className="flex min-h-11 flex-col gap-2 px-4 py-2.5 transition-colors hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={task.status === "done"}
                        disabled={isPending}
                        onChange={() =>
                          toggleStatus(
                            task.id,
                            task.status === "done" ? "open" : "done"
                          )
                        }
                        aria-label={
                          task.status === "done"
                            ? `Buka kembali tugas ${task.customer_name}`
                            : `Tandai selesai tugas ${task.customer_name}`
                        }
                        className="mt-0.5"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <Link
                            href={`/pelanggan?customer=${task.customer_id}`}
                            className="text-[13px] font-semibold text-ink hover:text-brand-accent hover:underline"
                          >
                            {task.customer_name}
                          </Link>
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-2">
                            <TypeIcon type={task.type} />
                            {task.type}
                          </span>
                          <span className="text-xs text-ink-3 tabular-nums">
                            {relativeDue(task)}
                          </span>
                        </div>
                        {task.note && (
                          <p className="mt-1 text-xs text-ink-2">{task.note}</p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
