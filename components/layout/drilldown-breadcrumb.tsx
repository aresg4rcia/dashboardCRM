"use client";

import { ChevronRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export interface DrilldownBreadcrumbProps {
  pageLabel: string;
}

export function DrilldownBreadcrumb({ pageLabel }: DrilldownBreadcrumbProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const region = searchParams.get("region");
  const branch = searchParams.get("branch");

  function navigateLevel(clearRegion: boolean, clearBranch: boolean) {
    const next = new URLSearchParams(searchParams.toString());
    if (clearRegion) next.delete("region");
    if (clearBranch) next.delete("branch");
    const qs = next.toString();
    const targetPath = pathname === "/operasional" && (clearRegion || clearBranch) ? "/" : pathname;
    router.push(qs ? `${targetPath}?${qs}` : targetPath);
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 items-center gap-1.5 text-sm"
    >
      <button
        type="button"
        onClick={() => navigateLevel(true, true)}
        className={`truncate transition-colors ${
          region || branch
            ? "text-ink-muted hover:text-brand-accent"
            : "font-semibold text-ink"
        }`}
      >
        Nasional
      </button>

      {region ? (
        <>
          <ChevronRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-ink-muted"
          />
          <button
            type="button"
            onClick={() => navigateLevel(false, true)}
            className={`truncate transition-colors ${
              branch
                ? "text-ink-muted hover:text-brand-accent"
                : "font-semibold text-ink"
            }`}
          >
            {region}
          </button>
        </>
      ) : null}

      {branch ? (
        <>
          <ChevronRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-ink-muted"
          />
          <span className="truncate font-semibold text-ink">{branch}</span>
        </>
      ) : null}

      {pathname !== "/" ? (
        <>
          <ChevronRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-ink-muted"
          />
          <span className="truncate text-ink-muted">{pageLabel}</span>
        </>
      ) : null}
    </nav>
  );
}
