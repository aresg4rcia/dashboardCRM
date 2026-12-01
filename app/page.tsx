import { Suspense } from "react";
import { ActiveFilterChips } from "@/components/dashboard/active-filter-chips";
import { ChartSection } from "@/components/dashboard/chart-section";
import { ChartsSkeleton } from "@/components/dashboard/charts-skeleton";
import { ExecutiveSkeleton } from "@/components/dashboard/executive-skeleton";
import { ExecutiveSummary } from "@/components/dashboard/executive-summary";
import type { RawSearchParams } from "@/lib/filters";

export default function RingkasanEksekutifPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      <section className="col-span-12 order-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Ringkasan Eksekutif
        </h1>
      </section>

      <Suspense fallback={null}>
        <ActiveFilterChips />
      </Suspense>

      <Suspense fallback={<ExecutiveSkeleton />}>
        <ExecutiveSummary searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<ChartsSkeleton />}>
        <ChartSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}
