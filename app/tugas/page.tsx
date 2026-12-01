import { Suspense } from "react";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { TaskBoard, type TaskGroupKey } from "@/components/tasks/task-board";
import { getTasksData } from "@/lib/data/tasks";
import type { RawSearchParams } from "@/lib/filters";

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (Array.isArray(value)) return value[0]?.trim() || null;
  return null;
}

function parseInitialGroup(params: RawSearchParams): TaskGroupKey | null {
  const raw = firstParam(params.group);
  return raw === "terlambat" ||
    raw === "hariIni" ||
    raw === "mendatang" ||
    raw === "selesai"
    ? raw
    : null;
}

async function TaskSection({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  await connection();
  const initialGroup = parseInitialGroup(await searchParams);
  const result = await getTasksData();

  if (!result.ok) {
    return (
      <Card className="col-span-12 border-status-danger-border bg-status-danger-bg">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-status-danger"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-danger">
                Daftar tugas gagal dimuat
              </h2>
              <p className="mt-1 text-xs text-ink">{result.error}</p>
            </div>
          </div>
          <StatusBadge status="danger" label="Gagal Dimuat" />
        </div>
      </Card>
    );
  }

  return (
    <Card className="col-span-12" padding="sm">
      <TaskBoard
        tasks={result.data}
        customers={result.customers}
        initialGroup={initialGroup}
      />
    </Card>
  );
}

function BoardSkeleton() {
  return (
    <Card className="col-span-12 flex flex-col gap-4" padding="sm">
      <div className="flex flex-wrap gap-2">
        {[96, 88, 92, 140, 120].map((width, index) => (
          <div
            key={index}
            className="h-8 animate-pulse rounded-control bg-surface-muted"
            style={{ width }}
          />
        ))}
      </div>
      {[0, 1, 2, 3].map((group) => (
        <div key={group} className="flex flex-col gap-2">
          <div className="h-4 w-32 animate-pulse rounded-control bg-surface-muted" />
          <div className="h-20 w-full animate-pulse rounded-control bg-surface-muted/70" />
          <div className="h-20 w-full animate-pulse rounded-control bg-surface-muted/70" />
        </div>
      ))}
    </Card>
  );
}

export default function TugasPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      <section className="col-span-12">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Tugas</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Tindak lanjut pelanggan: tertunda, hari ini, mendatang, dan yang sudah
          selesai.
        </p>
      </section>

      <Suspense fallback={<BoardSkeleton />}>
        <TaskSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}
