import type { ReactNode } from "react";

export type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: CardPadding;
  as?: "div" | "section" | "article";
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
}: CardProps) {
  return (
    <Component
      className={`rounded-card border border-border bg-surface shadow-card ${PADDING_MAP[padding]} ${className}`.trim()}
    >
      {children}
    </Component>
  );
}
