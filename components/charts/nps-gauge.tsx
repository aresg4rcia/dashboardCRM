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

  const radius = 68;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  const DirectionIcon = DIRECTION_ICON_MAP[deltaDirection];
  const formattedScore =
    score > 0
      ? `+${score.toLocaleString("id-ID", { maximumFractionDigits: 1 })}`
      : score.toLocaleString("id-ID", { maximumFractionDigits: 1 });

  return (
    <Card
      className="flex h-full flex-col justify-between"
      title="Net Promoter Score"
      infoText="Ukuran loyalitas pelanggan dari skala -100 sampai +100 (% Promoter - % Detractor)."
      action={<StatusBadge status={status} label={statusLabel} />}
      footerHref="/operasional"
      footerLabel="Lihat detail"
    >
      <p className="text-xs text-ink-2">{title}</p>

      <div className="my-3 flex flex-col items-center">
        <svg
          viewBox="0 0 180 108"
          className="w-full max-w-50"
          role="img"
          aria-label={`Skor NPS ${formattedScore} dari skala -100 sampai +100`}
        >
          {/* Lintasan abu gelap */}
          <path
            d="M 22 90 A 68 68 0 0 1 158 90"
            fill="none"
            stroke="var(--accent-100)"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Busur setengah lingkaran tebal berujung membulat warna putih */}
          <path
            d="M 22 90 A 68 68 0 0 1 158 90"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
          {/* Angka 28px di tengah */}
          <text
            x="90"
            y="78"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="28"
            fontWeight="600"
            className="tabular-nums"
          >
            {formattedScore}
          </text>
          <text
            x="90"
            y="98"
            textAnchor="middle"
            fill="var(--ink-3)"
            fontSize="10"
          >
            dari skala -100 sampai +100
          </text>
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs">
        <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
          <DirectionIcon aria-hidden="true" className="h-3.5 w-3.5" />
          {deltaText}
        </span>
        <span className="text-ink-3">{deltaPeriodLabel}</span>
      </div>
    </Card>
  );
}
