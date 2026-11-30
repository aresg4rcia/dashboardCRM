"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ChevronRight,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Ringkasan Eksekutif",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Operasional",
    href: "/operasional",
    icon: Activity,
  },
];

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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentLabel = getBreadcrumbLabel(pathname);

  const renderNavLinks = (compactOnTablet: boolean) => (
    <nav aria-label="Navigasi utama" className="flex flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            aria-current={isActive ? "page" : undefined}
            onClick={() => setMobileMenuOpen(false)}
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-surface-muted md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-ink-muted sm:inline">CRM BI</span>
              <ChevronRight
                aria-hidden="true"
                className="hidden h-4 w-4 shrink-0 text-ink-muted sm:inline"
              />
              <span className="truncate font-semibold text-ink">
                {currentLabel}
              </span>
            </nav>
          </div>

          {/* Slot kosong untuk filter global nanti */}
          <div
            id="global-filter-slot"
            aria-label="Slot filter global"
            className="flex items-center gap-2"
          />
        </header>

        {/* Area Konten dengan lebar maksimum & grid 12 kolom */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-4 lg:gap-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
