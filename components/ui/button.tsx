import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "outline" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "h-9 bg-ink text-canvas px-3.5 text-[13px] font-medium hover:bg-brand-accent-hover",
  outline:
    "h-9 border border-border bg-transparent text-ink px-3.5 text-[13px] font-medium hover:bg-surface-muted",
  icon: "h-9 w-9 border border-border bg-surface text-ink-2 hover:bg-surface-muted hover:text-ink justify-center",
};

export function Button({
  variant = "outline",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center gap-1.5 rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 disabled:pointer-events-none disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
