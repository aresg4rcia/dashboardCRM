import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import type { DeltaDirection } from "@/components/ui/kpi-card";

export interface NpsGaugeProps {
  title: string;
  score: number;
  deltaText: string;
  deltaDirection: DeltaDirection;
  deltaPeriodLabel: string;
  status: StatusTone;
  statusLabel: string;
}

const ARC_STROKE_MAP: Record<StatusTone, string> = {
  danger: "var(--status-danger)",
  warning: "var(--status-warning)",
  healthy: "var(--status-healthy)",
  opportunity: "var(--status-opportunity)",
  neutral: "var(--status-neutral)",
};

const DIRECTION_ICON_MAP = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  flat: Minus,
};

export function NpsGauge({
  title,
  score,
  deltaText,
  deltaDirection,
  deltaPeriodLabel,
  status,
  statusLabel,
}: NpsGaugeProps) {
  const clamped = Math.max(-100, Math.min(100, score));
  const ratio = (clamped + 100) / 200;

  // Geometri busur setengah lingkaran (r = 72, panjang busur = pi * 72)
  const radius = 72;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  const DirectionIcon = DIRECTION_ICON_MAP[deltaDirection];
  const formattedScore =
    score > 0
      ? `+${score.toLocaleString("id-ID", { maximumFractionDigits: 1 })}`
      : score.toLocaleString("id-ID", { maximumFractionDigits: 1 });

  return (
    <Card className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted">
            Net Promoter Score
          </p>
          <h2 className="mt-1 text-sm font-semibold text-ink">{title}</h2>
        </div>
        <StatusBadge status={status} label={statusLabel} />
      </div>

      <div className="my-3 flex flex-col items-center">
        <svg
          viewBox="0 0 180 105"
          className="w-full max-w-50"
          role="img"
          aria-label={`Skor NPS ${formattedScore} dari rentang -100 hingga +100`}
        >
          {/* Track latar */}
          <path
            d="M 18 90 A 72 72 0 0 1 162 90"
            fill="none"
            stroke="var(--border)"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Busur nilai aktif */}
          <path
            d="M 18 90 A 72 72 0 0 1 162 90"
            fill="none"
            stroke={ARC_STROKE_MAP[status]}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
          <text
            x="90"
            y="78"
            textAnchor="middle"
            className="fill-ink text-[26px] font-bold tabular-nums"
          >
            {formattedScore}
          </text>
          <text
            x="90"
            y="95"
            textAnchor="middle"
            className="fill-ink-muted text-[10px] font-medium"
          >
            dari skala -100 s/d +100
          </text>
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
        <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
          <DirectionIcon aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{deltaText}</span>
        </span>
        <span className="text-ink-muted">{deltaPeriodLabel}</span>
      </div>
    </Card>
  );
}
