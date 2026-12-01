"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BookOpen,
  ChevronsUpDown,
  HelpCircle,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { DrilldownBreadcrumb } from "@/components/layout/drilldown-breadcrumb";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { CommandPalette } from "@/components/layout/command-palette";
import { GuideTour } from "@/components/layout/guide-tour";
import { PrintButton } from "@/components/layout/print-button";
import { SiteFooter } from "@/components/layout/site-footer";

function getPageLabel(pathname: string): string {
  const matched = NAV_ITEMS.find((item) => item.href === pathname);
  if (matched) return matched.label;
  if (pathname === "/design") return "Sistem Desain";
  return "Halaman";
}

function NavLinksList({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qs = searchParams.toString();

  return (
    <div className="flex flex-col gap-4 px-3 py-3">
      {/* Seksi Platform */}
      <div>
        <p
          className={`mb-1.5 px-2.5 text-[11px] font-medium text-ink-3 ${
            collapsed ? "md:hidden" : ""
          }`}
        >
          Platform
        </p>
        <nav aria-label="Navigasi platform" className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            const hrefWithParams = qs ? `${item.href}?${qs}` : item.href;

            return (
              <Link
                key={item.href}
                href={hrefWithParams}
                title={item.label}
                aria-current={isActive ? "page" : undefined}
                onClick={onNavigate}
                className={`flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 ${
                  collapsed ? "md:justify-center" : ""
                } ${
                  isActive
                    ? "bg-surface-active text-ink"
                    : "text-ink-2 hover:bg-surface-muted hover:text-ink"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-ink" : "text-ink-3"
                  }`}
                />
                <span className={collapsed ? "md:hidden" : ""}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Seksi Sistem */}
      <div>
        <p
          className={`mb-1.5 px-2.5 text-[11px] font-medium text-ink-3 ${
            collapsed ? "md:hidden" : ""
          }`}
        >
          Sistem
        </p>
        <nav aria-label="Navigasi sistem" className="flex flex-col gap-0.5">
          <Link
            href={qs ? `/design?${qs}` : "/design"}
            title="Referensi UI"
            onClick={onNavigate}
            className={`flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 ${
              collapsed ? "md:justify-center" : ""
            } ${
              pathname === "/design"
                ? "bg-surface-active text-ink"
                : "text-ink-2 hover:bg-surface-muted hover:text-ink"
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0 text-ink-3" />
            <span className={collapsed ? "md:hidden" : ""}>Sistem Desain</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}

export function AppShell({
  children,
  topbarRight,
  topbarNotifications,
}: {
  children: React.ReactNode;
  topbarRight?: ReactNode;
  topbarNotifications?: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const pageLabel = getPageLabel(pathname);

  function triggerTour() {
    try {
      window.localStorage.setItem("crm-tour-done", "replay");
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event("crm:restart-tour"));
  }

  const renderSidebarBottom = (collapsed: boolean) => (
    <div
      className={`mt-auto space-y-2.5 p-3 ${collapsed ? "md:hidden" : ""}`}
    >
      {/* Kartu Tentang data (3 pintasan) */}
      <div className="rounded-card border border-border bg-surface p-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink">
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-ink-2" />
          <span>Tentang data</span>
        </div>
        <ul className="mt-2 space-y-1.5 text-xs text-ink-2">
          <li>
            <Link href="/" className="block hover:text-ink">
              &bull; Cara membaca
            </Link>
          </li>
          <li>
            <Link href="/design" className="block hover:text-ink">
              &bull; Definisi KPI
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={triggerTour}
              className="block text-left hover:text-ink"
            >
              &bull; Tur singkat
            </button>
          </li>
        </ul>
      </div>

      {/* Tautan Bantuan & Dokumentasi */}
      <div className="space-y-0.5 px-1">
        <button
          type="button"
          onClick={triggerTour}
          className="flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-xs text-ink-2 transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <HelpCircle aria-hidden="true" className="h-3.5 w-3.5 text-ink-3" />
          <span>Bantuan</span>
        </button>
        <Link
          href="/design"
          className="flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-xs text-ink-2 transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-ink-3" />
          <span>Dokumentasi</span>
        </Link>
      </div>

      {/* Pengalih Bisnis */}
      <div className="flex items-center justify-between gap-2 rounded-control border border-border bg-surface-muted px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-surface-active text-ink"
          >
            <Store className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink">Nusa Retail</p>
            <p className="truncate text-[11px] text-ink-3">8 cabang</p>
          </div>
        </div>
        <ChevronsUpDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-3" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas p-2 text-ink">
      {/* Panel utama membulat (radius 20px, jarak 8px dari tepi jendela) */}
      <div className="flex min-h-[calc(100vh-16px)] overflow-hidden rounded-panel border border-border bg-panel">
        {/* Sidebar Desktop (232px, bisa diciutkan) & Tablet */}
        <aside
          className={`hidden md:flex shrink-0 flex-col border-r border-border bg-panel transition-[width] duration-150 ${
            desktopCollapsed ? "md:w-[68px]" : "md:w-[68px] lg:w-[232px]"
          }`}
        >
          {/* Logo & tombol ciutkan */}
          <div className="flex h-14 items-center justify-between gap-2 px-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-ink text-canvas text-xs font-bold tracking-tight">
                NR
              </div>
              {!desktopCollapsed && (
                <span className="truncate text-sm font-semibold text-ink md:hidden lg:inline">
                  CRM Analytics
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDesktopCollapsed((v) => !v)}
              aria-label={
                desktopCollapsed ? "Bentangkan sidebar" : "Ciutkan sidebar"
              }
              title={
                desktopCollapsed ? "Bentangkan sidebar" : "Ciutkan sidebar"
              }
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-ink-3 transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
            >
              {desktopCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Pencarian Ctrl K */}
          {!desktopCollapsed && (
            <div className="px-3 pb-1 md:hidden lg:block">
              <CommandPalette variant="sidebar" />
            </div>
          )}

          <Suspense
            fallback={
              <div className="flex flex-col gap-2 px-3 py-4">
                <div className="h-9 rounded-[8px] bg-surface-muted" />
                <div className="h-9 rounded-[8px] bg-surface-muted" />
              </div>
            }
          >
            <NavLinksList
              collapsed={desktopCollapsed}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </Suspense>

          {renderSidebarBottom(desktopCollapsed)}
        </aside>

        {/* Drawer Mobile (< 768px) */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              aria-hidden="true"
              className="fixed inset-0 bg-canvas/70"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside
              aria-label="Menu navigasi mobile"
              className="relative z-10 flex w-[232px] max-w-[82vw] flex-col border-r border-border bg-panel"
            >
              <div className="flex h-14 items-center justify-between border-b border-border px-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-ink text-canvas text-xs font-bold">
                    NR
                  </div>
                  <span className="text-sm font-semibold text-ink">
                    CRM Analytics
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Tutup menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-muted hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="px-3 pt-3">
                <CommandPalette variant="sidebar" />
              </div>
              <Suspense fallback={null}>
                <NavLinksList
                  collapsed={false}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </Suspense>
              {renderSidebarBottom(false)}
            </aside>
          </div>
        )}

        {/* Kolom Konten Utama */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header Konten: judul halaman di kiri, kontrol periode + Filter + Ekspor di kanan */}
          <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-panel/90 px-4 py-3 backdrop-blur-md sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Buka menu navigasi"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted md:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-ink">
                  {pageLabel}
                </h1>
                <Suspense fallback={null}>
                  <DrilldownBreadcrumb pageLabel={pageLabel} />
                </Suspense>
              </div>
            </div>

            <div
              id="global-filter-slot"
              data-tour="filter"
              aria-label="Kontrol periode, filter, dan ekspor"
              className="flex flex-wrap items-center gap-2"
            >
              {topbarRight}
              {topbarNotifications}
              <PrintButton />
            </div>
          </header>

          {/* Grid Konten 12 Kolom (jarak 12px) */}
          <main className="page-fade-in mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
            <div className="grid grid-cols-12 gap-3">{children}</div>
          </main>
          <SiteFooter />
        </div>
      </div>
      <GuideTour />
    </div>
  );
}
