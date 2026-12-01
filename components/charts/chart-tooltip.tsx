export interface ChartTooltipRow {
  label: string;
  value: string;
  delta?: string;
}

export interface ChartTooltipCardProps {
  title: string;
  rows: ChartTooltipRow[];
  hint?: string;
}

export function ChartTooltipCard({ title, rows, hint }: ChartTooltipCardProps) {
  return (
    <div className="rounded-control border border-border bg-surface-muted px-3 py-2 text-xs text-ink">
      <p className="font-semibold text-ink">{title}</p>
      <div className="mt-1 space-y-0.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 tabular-nums">
            <span className="text-ink-2">{row.label}</span>
            <span className="font-semibold text-ink">
              {row.value}
              {row.delta ? (
                <span className="ml-1.5 font-normal text-ink-2">
                  ({row.delta})
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
      {hint ? (
        <p className="mt-1.5 border-t border-border pt-1 text-[11px] text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
