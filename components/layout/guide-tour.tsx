"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Compass, X } from "lucide-react";

const STORAGE_KEY = "crm-tour-v1";
const RESTART_EVENT = "crm:tour-restart";

const STEPS = [
  {
    target: "filter",
    title: "Mulai dari filter",
    text: "Batasi periode, wilayah, cabang, segmen, dan kanal sebelum membaca angka.",
  },
  {
    target: "kpi",
    title: "Baca kartu KPI lebih dulu",
    text: "Kartu ini merangkum hasil utama periode ini, lengkap dengan status dan arah perubahan.",
  },
  {
    target: "trend",
    title: "Lihat pergerakan pendapatan",
    text: "Grafik pendapatan menunjukkan tren bulan ke bulan supaya naik-turunnya langsung terlihat.",
  },
  {
    target: "churn",
    title: "Cek churn per wilayah",
    text: "Grafik ini menunjukkan wilayah dengan churn tertinggi agar tahu mana yang perlu ditangani dulu.",
  },
  {
    target: "about",
    title: "Kenali arti datanya",
    text: "Tombol Tentang data menjelaskan sumber angka dan arti warna status di seluruh halaman.",
  },
] as const;

type TourRect = { top: number; left: number; width: number; height: number };

function readTourState(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveTourState(value: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Penyimpanan tidak tersedia: status tetap berlaku untuk sesi ini.
  }
}

/** Tombol topbar untuk mengulang tur dari langkah pertama. */
export function ReplayTourButton() {
  const router = useRouter();
  const pathname = usePathname();

  function replay() {
    saveTourState("replay");
    if (pathname === "/") {
      window.dispatchEvent(new Event(RESTART_EVENT));
    } else {
      router.push("/");
    }
  }

  return (
    <button
      type="button"
      onClick={replay}
      aria-label="Ulangi tur"
      title="Ulangi tur"
      className="no-print inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:border-brand-accent hover:text-brand-accent"
    >
      <Compass aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span className="hidden lg:inline">Ulangi tur</span>
    </button>
  );
}

export function GuideTour() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<TourRect | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  const finish = useCallback(() => {
    setOpen(false);
    setRect(null);
    saveTourState("done");
  }, []);

  useEffect(() => {
    let startTimer = 0;

    function start() {
      setRect(null);
      setStepIndex(0);
      setOpen(true);
      saveTourState("done");
    }

    function onRestart() {
      start();
    }

    window.addEventListener(RESTART_EVENT, onRestart);

    if (pathname === "/" && readTourState() !== "done") {
      // Tunggu konten Suspense Ringkasan selesai sebelum menyorot elemen.
      startTimer = window.setTimeout(start, 350);
    }

    return () => {
      window.removeEventListener(RESTART_EVENT, onRestart);
      if (startTimer) window.clearTimeout(startTimer);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    let frame = 0;
    let timer = 0;
    let attempts = 0;
    const targetName = STEPS[stepIndex].target;

    function measure() {
      const target = document.querySelector<HTMLElement>(
        `[data-tour="${targetName}"]`
      );
      if (!target) {
        if (attempts < 40) {
          attempts += 1;
          frame = window.requestAnimationFrame(measure);
        }
        return;
      }

      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });

      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const box = target.getBoundingClientRect();
        const pad = 8;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const width = Math.max(0, Math.min(box.width + pad * 2, vw - 16));
        const height = Math.max(0, Math.min(box.height + pad * 2, vh - 16));
        const left = Math.max(8, Math.min(box.left - pad, vw - width - 8));
        const top = Math.max(8, Math.min(box.top - pad, vh - height - 8));
        setRect({ top, left, width, height });
      }, 240);
    }

    measure();

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [open, stepIndex]);

  useEffect(() => {
    if (open) nextButtonRef.current?.focus();
  }, [open, stepIndex]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        finish();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, finish]);

  if (!open) return null;

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const viewportWidth = typeof window === "undefined" ? 390 : window.innerWidth;
  const viewportHeight =
    typeof window === "undefined" ? 844 : window.innerHeight;
  const tooltipWidth = Math.min(360, viewportWidth - 24);
  const tooltipHeightEstimate = 190;

  let tooltipTop = Math.max(12, (viewportHeight - tooltipHeightEstimate) / 2);
  let tooltipLeft = Math.max(12, (viewportWidth - tooltipWidth) / 2);
  if (rect) {
    const below = rect.top + rect.height + 12;
    tooltipTop =
      below + tooltipHeightEstimate < viewportHeight
        ? below
        : Math.max(12, rect.top - tooltipHeightEstimate - 12);
    tooltipLeft = Math.max(
      12,
      Math.min(rect.left, viewportWidth - tooltipWidth - 12)
    );
  }

  return (
    <div className="fixed inset-0 z-[70]" role="presentation">
      {rect ? (
        <>
          <div
            aria-hidden="true"
            onClick={finish}
            className="absolute inset-x-0 top-0 bg-tour-overlay"
            style={{ height: Math.max(0, rect.top) }}
          />
          <div
            aria-hidden="true"
            onClick={finish}
            className="absolute inset-x-0 bottom-0 bg-tour-overlay"
            style={{ top: Math.min(viewportHeight, rect.top + rect.height) }}
          />
          <div
            aria-hidden="true"
            onClick={finish}
            className="absolute bg-tour-overlay"
            style={{
              top: rect.top,
              left: 0,
              width: Math.max(0, rect.left),
              height: rect.height,
            }}
          />
          <div
            aria-hidden="true"
            onClick={finish}
            className="absolute bg-tour-overlay"
            style={{
              top: rect.top,
              left: Math.min(viewportWidth, rect.left + rect.width),
              right: 0,
              height: rect.height,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-card border-2 border-brand-accent"
            style={rect}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          onClick={finish}
          className="absolute inset-0 bg-tour-overlay"
        />
      )}

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-tour-title"
        aria-describedby="guide-tour-text"
        className="absolute rounded-card border border-border bg-surface p-4 shadow-card"
        style={{ top: tooltipTop, left: tooltipLeft, width: tooltipWidth }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-accent tabular-nums">
            Langkah {stepIndex + 1} dari {STEPS.length}
          </span>
          <button
            type="button"
            onClick={finish}
            aria-label="Tutup tur"
            className="rounded-control p-1 text-ink-muted transition-colors hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <h2 id="guide-tour-title" className="mt-2 text-sm font-bold text-ink">
          {step.title}
        </h2>
        <p
          id="guide-tour-text"
          className="mt-1 text-xs leading-relaxed text-ink-muted"
        >
          {step.text}
        </p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finish}
            className="rounded-control px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Lewati
          </button>
          <button
            ref={nextButtonRef}
            type="button"
            onClick={() => {
              if (isLast) {
                finish();
                return;
              }
              setRect(null);
              setStepIndex((index) => Math.min(index + 1, STEPS.length - 1));
            }}
            className="inline-flex items-center gap-1.5 rounded-control bg-brand-accent px-3 py-2 text-xs font-semibold text-surface transition-colors hover:bg-brand-accent-hover"
          >
            {isLast ? "Selesai" : "Lanjut"}
            {!isLast && (
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
