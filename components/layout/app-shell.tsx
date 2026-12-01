"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, X } from "lucide-react";
import { DrilldownBreadcrumb } from "@/components/layout/drilldown-breadcrumb";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { CommandPalette } from "@/components/layout/command-palette";
import { GuideTour, ReplayTourButton } from "@/components/layout/guide-tour";
import { PrintButton } from "@/components/layout/print-button";
import { SiteFooter } from "@/components/layout/site-footer";
import { ThemeToggle } from "@/components/layout/theme-toggle";

function getBreadcrumbLabel(pathname: string): string {
  const matched = NAV_ITEMS.find((item) => item.href === pathname);
  if (matched) {
    return matched.label;
  }
  if (pathname === "/design") {
    return "Sistem Desain (Contoh)";
  }
  return "Halaman";
}

function NavLinksList({
  compactOnTablet,
  onNavigate,
}: {
  compactOnTablet: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qs = searchParams.toString();

  return (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-1 px-3 py-4">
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
            className={`relative flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors ${
              compactOnTablet ? "md:justify-center lg:justify-start" : ""
            } ${
              isActive
                ? "bg-surface-muted text-ink"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-brand-accent"
              />
            )}
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive ? "text-brand-accent" : "text-ink-muted"
              }`}
            />
            <span className={compactOnTablet ? "md:hidden lg:inline" : ""}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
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
  const currentLabel = getBreadcrumbLabel(pathname);

  const renderNavLinks = (compactOnTablet: boolean) => (
    <Suspense
      fallback={
        <div className="flex flex-col gap-2 px-3 py-4">
          <div className="h-9 rounded-control bg-surface-muted" />
          <div className="h-9 rounded-control bg-surface-muted" />
        </div>
      }
    >
      <NavLinksList
        compactOnTablet={compactOnTablet}
        onNavigate={() => setMobileMenuOpen(false)}
      />
    </Suspense>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Sidebar Desktop (232px) & Tablet (icon-only 72px di bawah 1024px) */}
      <aside className="hidden md:flex md:w-[72px] lg:w-[232px] shrink-0 flex-col border-r border-border bg-surface">
        <div className="flex h-16 items-center gap-3 border-b border-border px-4 md:justify-center lg:justify-start">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-accent text-surface text-xs font-bold tracking-tight">
            BI
          </div>
          <div className="min-w-0 md:hidden lg:block">
            <p className="truncate text-sm font-semibold text-ink">
              CRM Analytics
            </p>
            <p className="truncate text-xs text-ink-muted">
              Business Intelligence
            </p>
          </div>
        </div>
        {renderNavLinks(true)}
      </aside>

      {/* Drawer Mobile (< 768px) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-brand-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            aria-label="Menu navigasi mobile"
            className="relative z-10 flex w-[232px] max-w-[80vw] flex-col border-r border-border bg-surface"
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-accent text-surface text-xs font-bold tracking-tight">
                  BI
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    CRM Analytics
                  </p>
                  <p className="text-xs text-ink-muted">
                    Business Intelligence
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <Suspense
              fallback={
                <span className="truncate text-sm font-semibold text-ink">
                  {currentLabel}
                </span>
              }
            >
              <DrilldownBreadcrumb pageLabel={currentLabel} />
            </Suspense>
          </div>

          {/* Aksi topbar: pencarian cepat, tema, dan ekspor Ringkasan */}
          <div className="flex items-center gap-1.5">
            {topbarNotifications}
            <CommandPalette />
            <ThemeToggle />
            <ReplayTourButton />
            {pathname === "/" && <PrintButton />}
          </div>

          {/* Slot filter global */}
          <div
            id="global-filter-slot"
            data-tour="filter"
            aria-label="Slot filter global"
            className="flex flex-wrap items-center gap-2"
          >
            {topbarRight}
          </div>
        </header>

        {/* Area Konten dengan lebar maksimum & grid 12 kolom */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-4 lg:gap-6">{children}</div>
        </main>
        <SiteFooter />
      </div>
      <GuideTour />
    </div>
  );
}
