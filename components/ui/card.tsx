import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, MoreHorizontal } from "lucide-react";
import { InfoPopover } from "@/components/ui/info-popover";

export type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: CardPadding;
  as?: "div" | "section" | "article";
  interactive?: boolean;
  title?: string;
  infoText?: string;
  action?: ReactNode;
  showMoreAction?: boolean;
  footerHref?: string;
  footerLabel?: string;
}

const PADDING_MAP: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export function Card({
  children,
  className = "",
  padding = "md",
  as: Component = "div",
  title,
  infoText,
  action,
  showMoreAction = false,
  footerHref,
  footerLabel = "Lihat detail",
}: CardProps) {
  const hasHeader = Boolean(title || action || showMoreAction);

  return (
    <Component
      className={`rounded-card border border-border bg-surface ${PADDING_MAP[padding]} ${className}`.trim()}
    >
      {hasHeader ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {title ? (
              <h2 className="truncate text-sm font-semibold text-ink">
                {title}
              </h2>
            ) : null}
            {infoText ? <InfoPopover text={infoText} /> : null}
          </div>
          {action ? (
            <div className="shrink-0">{action}</div>
          ) : showMoreAction ? (
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 items-center justify-center rounded-control text-ink-3"
            >
              <MoreHorizontal className="h-4 w-4" />
            </span>
          ) : null}
        </div>
      ) : null}

      {children}

      {footerHref ? (
        <div className="mt-4 border-t border-border pt-2.5">
          <Link
            href={footerHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
          >
            <span>{footerLabel}</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}
    </Component>
  );
}
