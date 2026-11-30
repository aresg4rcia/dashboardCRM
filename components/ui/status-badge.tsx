import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Minus,
} from "lucide-react";

export type StatusTone =
  | "danger"
  | "warning"
  | "healthy"
  | "opportunity"
  | "neutral";

export interface StatusBadgeProps {
  status: StatusTone;
  label: string;
  className?: string;
}

const STATUS_STYLES: Record<
  StatusTone,
  { container: string; icon: typeof CheckCircle2 }
> = {
  danger: {
    container:
      "bg-status-danger-bg text-status-danger border-status-danger-border",
    icon: AlertCircle,
  },
  warning: {
    container:
      "bg-status-warning-bg text-status-warning border-status-warning-border",
    icon: AlertTriangle,
  },
  healthy: {
    container:
      "bg-status-healthy-bg text-status-healthy border-status-healthy-border",
    icon: CheckCircle2,
  },
  opportunity: {
    container:
      "bg-status-opportunity-bg text-status-opportunity border-status-opportunity-border",
    icon: ArrowUpRight,
  },
  neutral: {
    container:
      "bg-status-neutral-bg text-status-neutral border-status-neutral-border",
    icon: Minus,
  },
};

export function StatusBadge({
  status,
  label,
  className = "",
}: StatusBadgeProps) {
  const { container, icon: Icon } = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1 text-xs font-medium ${container} ${className}`.trim()}
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
