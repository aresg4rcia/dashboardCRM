"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock3,
  TrendingDown,
  X,
} from "lucide-react";
import type { StatusTone } from "@/components/ui/status-badge";
import type { NotificationIconKey, NotificationItem } from "@/lib/notifications";

const STORAGE_KEY = "crm-notifications-read-v1";

const ICONS: Record<NotificationIconKey, typeof AlertCircle> = {
  alert: AlertCircle,
  warning: AlertTriangle,
  clock: Clock3,
  "trend-down": TrendingDown,
};

const TONE_STYLES: Record<StatusTone, string> = {
  danger:
    "border-status-danger-border bg-status-danger-bg text-status-danger",
  warning:
    "border-status-warning-border bg-status-warning-bg text-status-warning",
  healthy:
    "border-status-healthy-border bg-status-healthy-bg text-status-healthy",
  opportunity:
    "border-status-opportunity-border bg-status-opportunity-bg text-status-opportunity",
  neutral:
    "border-status-neutral-border bg-status-neutral-bg text-status-neutral",
};

function persistReadIds(ids: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Penyimpanan tidak tersedia: status tetap berlaku untuk sesi ini.
  }
}

export function NotificationCenter({ items }: { items: NotificationItem[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          setReadIds(
            Array.from(
              new Set(parsed.filter((id): id is string => typeof id === "string"))
            )
          );
        }
      } catch {
        setReadIds([]);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  function markRead(id: string) {
    const next = readIds.includes(id) ? readIds : [...readIds, id];
    setReadIds(next);
    persistReadIds(next);
  }

  function markAllRead() {
    const next = Array.from(new Set([...readIds, ...items.map((i) => i.id)]));
    setReadIds(next);
    persistReadIds(next);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={`Notifikasi, ${unreadCount} belum dibaca`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="no-print relative inline-flex h-8 w-8 items-center justify-center rounded-control border border-border bg-surface text-ink-muted transition-colors hover:border-brand-accent hover:text-brand-accent"
      >
        <Bell aria-hidden="true" className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-status-danger px-1 text-[10px] font-bold text-surface tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-labelledby="notification-title"
          className="absolute right-0 top-10 z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-card border border-border bg-surface shadow-card"
        >
          <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <h2
                id="notification-title"
                className="text-sm font-bold text-ink"
              >
                Notifikasi
              </h2>
              <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                {unreadCount} belum dibaca
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup notifikasi"
              className="rounded-control p-1 text-ink-muted transition-colors hover:text-ink"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-ink-muted">
              Tidak ada notifikasi dari data saat ini.
            </p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
              {items.map((item) => {
                const Icon = ICONS[item.icon];
                const isRead = readIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={() => {
                        markRead(item.id);
                        setOpen(false);
                      }}
                      className={`flex gap-3 px-4 py-3 transition-colors hover:bg-surface-muted ${
                        isRead ? "opacity-70" : ""
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-control border ${TONE_STYLES[item.tone]}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-ink">
                            {item.label}
                          </span>
                          {!isRead && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent"
                            />
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-ink">
                          {item.text}
                        </span>
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-accent">
                          Lihat detail
                          <span aria-hidden="true">→</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
            <span className="text-[11px] text-ink-muted">
              Dihitung dari data dashboard
            </span>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-accent transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              Tandai semua dibaca
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
