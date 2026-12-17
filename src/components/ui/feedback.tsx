import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} aria-hidden="true" className={cn("rounded-md bg-brand-tint motion-safe:animate-pulse", className)} />;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-2 rounded-card border border-border bg-card p-6 text-center">
      <Icon name="inventory_2" className="text-brand-dark" />
      <p className="font-heading font-bold">{title}</p>
      {children}
    </div>
  );
}

export function ErrorState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="grid justify-items-center gap-3 rounded-card border border-border bg-card p-6 text-center">
      <Icon name="error" className="text-destructive" />
      <h2 className="font-heading text-section font-bold">{title}</h2>
      {children}
    </section>
  );
}
