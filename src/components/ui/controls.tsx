import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";

type Variant = "primary" | "secondary" | "outline" | "ghost";

export function buttonClass(variant: Variant = "primary", className?: string) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
    {
      primary: "bg-primary text-primary-foreground hover:bg-destructive",
      secondary: "bg-brand-dark text-card hover:bg-foreground",
      outline: "border border-border bg-card text-brand-dark hover:bg-brand-tint",
      ghost: "text-brand-dark hover:underline",
    }[variant],
    className,
  );
}

export function Button({ variant, className, type = "button", loading, disabled, children, ...props }: ComponentProps<"button"> & {
  variant?: Variant; loading?: boolean;
}) {
  return <button {...props} type={type} className={buttonClass(variant, className)} disabled={disabled || loading} aria-busy={loading}>
    {loading && <Icon name="progress_activity" className="motion-safe:animate-spin" />}
    {children}
  </button>;
}

const field = "min-h-11 min-w-0 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground aria-invalid:border-destructive";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={cn(field, className)} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select {...props} className={cn(field, "wise-select", className)} />;
}

const tones = {
  brand: "bg-brand-tint text-brand-dark",
  neutral: "bg-muted text-muted-foreground",
  promo: "bg-promo-soft text-destructive",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
};

export function Badge({ tone = "brand", className, children }: { tone?: keyof typeof tones; className?: string; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs leading-none font-medium", tones[tone], className)}>{children}</span>;
}

export function Chip({ href, selected, children }: { href: string; selected?: boolean; children: ReactNode }) {
  return <Link href={href} aria-current={selected ? "true" : undefined}
    className={cn("inline-flex min-h-11 items-center text-xs font-medium", selected ? "font-bold underline" : "hover:underline")}>
    <span className="rounded-full bg-card px-3 py-1.5 text-brand-dark">{children}</span>
  </Link>;
}
