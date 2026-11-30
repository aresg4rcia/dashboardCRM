import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { StatusTone } from "@/components/ui/status-badge";

export type DeltaDirection = "up" | "down" | "flat";

export interface KpiCardProps {
  label: string;
  value: string;
  deltaValue: string;
  deltaDirection: DeltaDirection;
  deltaPeriodLabel?: string;
  status: StatusTone;
  sparkline?: ReactNode;
  detailHref?: string;
  detailLabel?: string;
  className?: string;
}

const DELTA_STYLES: Record<StatusTone, string> = {
  danger:
    "bg-status-danger-bg text-status-danger border-status-danger-border",
  warning:
    "bg-status-warning-bg text-status-warning border-status-warning-border",
  healthy:
    "bg-status-healthy-bg text-status-healthy border-status-healthy-border",
  opportunity:
    "bg-status-opportunity-bg text-status-opportunity border-status-opportunity-border",
  neutral:
    "bg-status-neutral-bg text-status-neutral border-status-neutral-border",
};

const DIRECTION_ICON_MAP = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  flat: Minus,
};

export function KpiCard({
  label,
  value,
  deltaValue,
  deltaDirection,
  deltaPeriodLabel,
  status,
  sparkline,
  detailHref,
  detailLabel = "Lihat detail",
  className = "",
}: KpiCardProps) {
  const DirectionIcon = DIRECTION_ICON_MAP[deltaDirection];

  return (
    <Card padding="none" className={`flex flex-col ${className}`.trim()}>
      <div className="flex flex-1 items-start justify-between gap-4 p-5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-ink-muted">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink tabular-nums">
            {value}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-control border px-2 py-0.5 text-xs font-semibold tabular-nums ${DELTA_STYLES[status]}`}
            >
              <DirectionIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span>{deltaValue}</span>
            </span>
            {deltaPeriodLabel ? (
              <span className="text-xs text-ink-muted">{deltaPeriodLabel}</span>
            ) : null}
          </div>
        </div>

        {sparkline ? (
          <div className="flex shrink-0 items-center self-center">
            {sparkline}
          </div>
        ) : null}
      </div>

      {detailHref ? (
        <div className="border-t border-border px-5 py-2.5">
          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink transition-colors hover:text-brand-accent"
          >
            <span>{detailLabel}</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}
    </Card>
  );
}
