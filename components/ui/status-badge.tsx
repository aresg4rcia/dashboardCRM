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
  { container: string; dot: string }
> = {
  danger: {
    container:
      "bg-status-danger-bg text-status-danger border-status-danger-border",
    dot: "bg-status-danger",
  },
  warning: {
    container:
      "bg-status-warning-bg text-status-warning border-status-warning-border",
    dot: "bg-status-warning",
  },
  healthy: {
    container:
      "bg-status-healthy-bg text-status-healthy border-status-healthy-border",
    dot: "bg-status-healthy",
  },
  opportunity: {
    container:
      "bg-surface-muted text-ink-2 border-border",
    dot: "bg-ink-2",
  },
  neutral: {
    container:
      "bg-surface-muted text-ink-2 border-border",
    dot: "bg-ink-3",
  },
};

export function StatusBadge({
  status,
  label,
  className = "",
}: StatusBadgeProps) {
  const { container, dot } = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${container} ${className}`.trim()}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full shrink-0 ${dot}`} />
      <span>{label}</span>
    </span>
  );
}
