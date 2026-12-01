import { Suspense } from "react";
import type { Metadata } from "next";
import { ActiveFilterChips } from "@/components/dashboard/active-filter-chips";
import { ChartSection } from "@/components/dashboard/chart-section";
import { ChartsSkeleton } from "@/components/dashboard/charts-skeleton";
import { ExecutiveSkeleton } from "@/components/dashboard/executive-skeleton";
import { ExecutiveSummary } from "@/components/dashboard/executive-summary";
import type { RawSearchParams } from "@/lib/filters";

export const metadata: Metadata = {
  title: "Ringkasan Eksekutif",
};

export default function RingkasanEksekutifPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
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
