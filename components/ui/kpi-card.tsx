import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CountUpValue } from "@/components/ui/count-up-value";
import { InfoPopover } from "@/components/ui/info-popover";
import type { StatusTone } from "@/components/ui/status-badge";

export type DeltaDirection = "up" | "down" | "flat";

export interface KpiCardProps {
  label: string;
  value: string;
  deltaValue: string;
  deltaDirection: DeltaDirection;
  deltaPeriodLabel?: string;
  status: StatusTone;
  icon?: ReactNode;
  infoText?: string;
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
  icon,
  infoText,
  sparkline,
  detailHref,
  detailLabel = "Lihat detail",
  className = "",
}: KpiCardProps) {
  const DirectionIcon = DIRECTION_ICON_MAP[deltaDirection];

  return (
    <Card padding="none" className={`flex flex-col ${className}`.trim()}>
      <div className="flex flex-1 items-start justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {icon ? (
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-50 text-brand-accent"
              >
                {icon}
              </span>
            ) : null}
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-ink-3">
              {label}
            </p>
            {infoText ? <InfoPopover text={infoText} /> : null}
          </div>
          <p className="mt-2 text-[28px] leading-tight font-bold tracking-tight text-ink tabular-nums">
            <CountUpValue text={value} />
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${DELTA_STYLES[status]}`}
            >
              <DirectionIcon aria-hidden="true" className="h-3 w-3 shrink-0" />
              <span>{deltaValue}</span>
            </span>
            {deltaPeriodLabel ? (
              <span className="text-[11px] text-ink-3">{deltaPeriodLabel}</span>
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
        <div className="border-t border-border px-4 py-2">
          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 transition-colors hover:text-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            <span>{detailLabel}</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}
    </Card>
  );
}
