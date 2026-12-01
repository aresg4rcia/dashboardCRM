"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/nav-items";

interface CustomerHit {
  id: string;
  name: string;
}

interface PaletteItem {
  key: string;
  label: string;
  hint: string;
  href: string;
}

export function CommandPalette({
  variant = "topbar",
}: {
  variant?: "topbar" | "sidebar";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerHit[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const trimmed = query.trim();
  const canSearchCustomers = trimmed.length >= 2;

  useEffect(() => {
    if (!canSearchCustomers) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/customers/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : []))
        .then((data: unknown) => {
          if (Array.isArray(data)) setResults(data as CustomerHit[]);
        })
        .catch(() => setResults([]));
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [canSearchCustomers, trimmed]);

  const needle = trimmed.toLocaleLowerCase("id-ID");
  const pageItems: PaletteItem[] = NAV_ITEMS.filter((item) =>
    item.label.toLocaleLowerCase("id-ID").includes(needle)
  ).map((item) => ({
    key: item.href,
    label: item.label,
    hint: "Halaman",
    href: item.href,
  }));

  const customerItems: PaletteItem[] = canSearchCustomers
    ? results.map((customer) => ({
        key: `customer-${customer.id}`,
        label: customer.name,
        hint: "Pelanggan",
        href: `/pelanggan?customer=${customer.id}`,
      }))
    : [];

  const items = [...pageItems, ...customerItems];
  const selectedIndex = Math.min(activeIndex, Math.max(0, items.length - 1));

  const activate = useCallback(
    (item: PaletteItem) => {
      setOpen(false);
      setQuery("");
      router.push(item.href);
    },
    [router]
  );

  return (
    <>
      {variant === "sidebar" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka pencarian cepat"
          className="no-print flex h-9 w-full items-center justify-between gap-2 rounded-control border border-border bg-surface-muted/60 px-2.5 text-xs text-ink-3 transition-colors hover:border-brand-accent hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <span className="flex items-center gap-2 truncate">
            <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Cari cepat…</span>
          </span>
          <kbd className="shrink-0 rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-3">
            Ctrl K
          </kbd>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka pencarian cepat"
          className="no-print inline-flex h-9 items-center gap-1.5 rounded-control border border-border bg-surface px-2.5 text-xs font-medium text-ink-2 transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden lg:inline">Cari…</span>
          <kbd className="hidden rounded bg-surface-muted px-1 text-[10px] font-medium text-ink-3 sm:inline">
            Ctrl K
          </kbd>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Palet perintah"
          className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/40 p-4 pt-[10vh]"
        >
          <div className="w-full max-w-lg rounded-card border border-border bg-surface-muted">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Search
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-ink-muted"
              />
              <input
                ref={inputRef}
                role="combobox"
                aria-expanded="true"
                aria-controls="command-results"
                aria-label="Cari halaman atau pelanggan"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      items.length === 0 ? 0 : (index + 1) % items.length
                    );
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      items.length === 0
                        ? 0
                        : (index - 1 + items.length) % items.length
                    );
                  } else if (event.key === "Enter") {
                    event.preventDefault();
                    const item = items[selectedIndex];
                    if (item) activate(item);
                  }
                }}
                placeholder="Cari halaman atau pelanggan…"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup pencarian"
                className="rounded-control p-1 text-ink-muted transition-colors hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div
              id="command-results"
              role="listbox"
              aria-label="Hasil pencarian"
              className="max-h-80 overflow-y-auto p-2"
            >
              {items.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-ink-muted">
                  {canSearchCustomers
                    ? "Mencari pelanggan…"
                    : "Tidak ada halaman yang cocok."}
                </p>
              ) : (
                items.map((item, index) => (
                  <button
                    key={item.key}
                    type="button"
                    role="option"
                    aria-selected={index === selectedIndex}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => activate(item)}
                    className={`flex w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-sm transition-colors ${
                      index === selectedIndex
                        ? "bg-surface-muted text-ink"
                        : "text-ink"
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="shrink-0 text-xs text-ink-muted">
                      {item.hint}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-border px-4 py-2 text-[11px] text-ink-muted">
              ↑↓ pilih · Enter buka · Esc tutup · minimal 2 huruf untuk pelanggan
            </div>
          </div>
        </div>
      )}
    </>
  );
}
