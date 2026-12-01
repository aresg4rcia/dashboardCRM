import { Suspense } from "react";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ActiveFilterChips } from "@/components/dashboard/active-filter-chips";
import { TaskSummaryCards } from "@/components/operational/task-summary-cards";
import { LeadFunnelChart } from "@/components/operational/lead-funnel-chart";
import { ChannelConversionChart } from "@/components/operational/channel-conversion-chart";
import { AtRiskTable } from "@/components/operational/at-risk-table";
import {
  getTaskSummary,
  getLeadFunnel,
  getChannelConversion,
  getAtRiskCustomers,
} from "@/lib/data/operational";
import {
  parseGlobalFilters,
  type RawSearchParams,
} from "@/lib/filters";

// ---------------------------------------------------------------------------
// Kartu tugas — Server Component
// ---------------------------------------------------------------------------

async function TaskSummarySection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = await searchParams;
  const filters = parseGlobalFilters(rawParams);
  const result = await getTaskSummary(filters);

  if (!result.ok) {
    return (
      <Card className="col-span-12 border-status-danger-border bg-status-danger-bg">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-danger">
                Ringkasan tugas gagal dimuat
              </h2>
              <p className="mt-1 text-xs text-ink">{result.error}</p>
            </div>
          </div>
          <StatusBadge status="danger" label="Gagal Dimuat" />
        </div>
      </Card>
    );
  }

  return <TaskSummaryCards data={result.data} />;
}

// ---------------------------------------------------------------------------
// Panel pipeline — Server Component
// ---------------------------------------------------------------------------

async function PipelineSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = await searchParams;
  const filters = parseGlobalFilters(rawParams);

  const [funnelResult, conversionResult] = await Promise.all([
    getLeadFunnel(filters),
    getChannelConversion(filters),
  ]);

  return (
    <>
      {/* Funnel */}
      <Card className="col-span-12 md:col-span-6 order-2">
        {funnelResult.ok ? (
          <LeadFunnelChart data={funnelResult.data} />
        ) : (
          <div className="flex items-start justify-between gap-2 rounded-control border border-status-danger-border bg-status-danger-bg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-status-danger"
              />
              <div>
                <p className="text-xs font-semibold text-status-danger">
                  Funnel lead gagal dimuat
                </p>
                <p className="mt-0.5 text-xs text-ink">{funnelResult.error}</p>
              </div>
            </div>
            <StatusBadge status="danger" label="Gagal Dimuat" />
          </div>
        )}
      </Card>

      {/* Konversi per kanal */}
      <Card className="col-span-12 md:col-span-6 order-3">
        {conversionResult.ok ? (
          <ChannelConversionChart data={conversionResult.data} />
        ) : (
          <div className="flex items-start justify-between gap-2 rounded-control border border-status-danger-border bg-status-danger-bg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-status-danger"
              />
              <div>
                <p className="text-xs font-semibold text-status-danger">
                  Konversi per kanal gagal dimuat
                </p>
                <p className="mt-0.5 text-xs text-ink">{conversionResult.error}</p>
              </div>
            </div>
            <StatusBadge status="danger" label="Gagal Dimuat" />
          </div>
        )}
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// Tabel At Risk — Server Component (melempar data ke client component)
// ---------------------------------------------------------------------------

async function AtRiskSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const rawParams = await searchParams;
  const filters = parseGlobalFilters(rawParams);

  // Sort & paginasi dari URL
  const sortRaw = typeof rawParams.sort === "string" ? rawParams.sort : "risk_score";
  const sortKey =
    sortRaw === "revenue_12m" || sortRaw === "last_order_at"
      ? sortRaw
      : "risk_score";
  const ascRaw = typeof rawParams.asc === "string" ? rawParams.asc : "0";
  const asc = ascRaw === "1";
  const pageRaw = typeof rawParams.page === "string" ? parseInt(rawParams.page, 10) : 1;
  const page = isNaN(pageRaw) || pageRaw < 1 ? 1 : pageRaw;
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  const result = await getAtRiskCustomers(filters, {
    sort: sortKey,
    asc,
    offset,
    limit: pageSize,
  });

  if (!result.ok) {
    return (
      <Card className="col-span-12 order-4">
        <AtRiskTable
          rows={[]}
          totalCount={0}
          currentPage={1}
          pageSize={pageSize}
          currentSort={sortKey}
          currentAsc={asc}
          error={result.error}
        />
      </Card>
    );
  }

  return (
    <Card className="col-span-12 order-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-ink">
          Pelanggan Berisiko — Perlu Tindakan Segera
        </h2>
      </div>
      <AtRiskTable
        rows={result.data}
        totalCount={result.totalCount}
        currentPage={page}
        pageSize={pageSize}
        currentSort={sortKey}
        currentAsc={asc}
      />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Skeleton fallback
// ---------------------------------------------------------------------------

function CardsSkeleton() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <Card
          key={i}
          className="col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-3.5 w-32 animate-pulse rounded-control bg-surface-muted" />
            <div className="h-4 w-4 animate-pulse rounded-control bg-surface-muted" />
          </div>
          <div className="h-8 w-16 animate-pulse rounded-control bg-surface-muted" />
          <div className="h-3 w-44 animate-pulse rounded-control bg-surface-muted" />
        </Card>
      ))}
    </>
  );
}

function PanelSkeleton() {
  return (
    <>
      <Card className="col-span-12 md:col-span-6 order-2 flex flex-col gap-3">
        <div className="h-4 w-56 animate-pulse rounded-control bg-surface-muted" />
        <div className="space-y-3 py-2">
          {[88, 72, 54, 38, 26, 18].map((w, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="h-3 w-16 animate-pulse rounded-control bg-surface-muted" />
              <div
                className="h-6 animate-pulse rounded-control bg-surface-muted"
                style={{ width: `${w}%` }}
              />
            </div>
          ))}
        </div>
      </Card>
      <Card className="col-span-12 md:col-span-6 order-3 flex flex-col gap-3">
        <div className="h-4 w-52 animate-pulse rounded-control bg-surface-muted" />
        <div className="flex h-48 items-end justify-around gap-4 pt-4">
          {[65, 85, 45, 70].map((h, idx) => (
            <div
              key={idx}
              className="w-12 animate-pulse rounded-t bg-surface-muted"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </Card>
    </>
  );
}

function TableSkeleton() {
  return (
    <Card className="col-span-12 order-4 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="h-4 w-60 animate-pulse rounded-control bg-surface-muted" />
        <div className="h-3.5 w-28 animate-pulse rounded-control bg-surface-muted" />
      </div>
      <div className="space-y-2.5">
        <div className="h-8 w-full animate-pulse rounded-control bg-surface-muted" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-10 w-full animate-pulse rounded-control bg-surface-muted/70"
          />
        ))}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function OperasionalPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      {/* Judul halaman */}
      <section className="col-span-12 order-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Operasional
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pantau tugas, pipeline lead, dan pelanggan berisiko secara real-time.
        </p>
      </section>

      {/* Filter aktif */}
      <Suspense fallback={null}>
        <ActiveFilterChips />
      </Suspense>

      {/* Kartu ringkasan tugas */}
      <Suspense fallback={<CardsSkeleton />}>
        <TaskSummarySection searchParams={searchParams} />
      </Suspense>

      {/* Panel pipeline */}
      <Suspense fallback={<PanelSkeleton />}>
        <PipelineSection searchParams={searchParams} />
      </Suspense>

      {/* Tabel pelanggan At Risk */}
      <Suspense fallback={<TableSkeleton />}>
        <AtRiskSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}
