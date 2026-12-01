interface EmptyStateProps {
  title: string;
  hint: string;
  className?: string;
}

export function EmptyState({
  title,
  hint,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-control border border-border bg-surface-muted/60 px-4 py-8 text-center ${className}`.trim()}
    >
      <svg
        width="56"
        height="44"
        viewBox="0 0 56 44"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="4"
          width="52"
          height="36"
          rx="6"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.5"
        />
        <rect x="11" y="24" width="6" height="10" rx="1.5" fill="var(--accent-100)" />
        <rect x="21" y="18" width="6" height="16" rx="1.5" fill="var(--accent-200)" />
        <rect x="31" y="21" width="6" height="13" rx="1.5" fill="var(--accent-100)" />
        <path
          d="M41 16L45 20M45 16L41 20"
          stroke="var(--ink-2)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="max-w-xs text-xs text-ink-2">{hint}</p>
    </div>
  );
}
