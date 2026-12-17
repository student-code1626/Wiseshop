import type { ReactNode } from "react";

export function DashboardPanel({ title, action, children, className }: {
  title: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return <section className={"min-w-0 overflow-hidden rounded-card border border-border bg-card " + (className ?? "")}>
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 lg:px-6">
      <h2 className="font-heading text-section font-bold">{title}</h2>{action}
    </div>
    {children}
  </section>;
}

export function Metric({ label, value, description }: { label: string; value: string | number; description?: string }) {
  return <div className="min-w-0 p-4">
    <p className="text-detail text-muted-foreground">{label}</p>
    <p className="mt-1 break-words font-heading text-section font-bold tabular-nums">{value}</p>
    {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
  </div>;
}

export function DashboardLoading() {
  return <div role="status" className="space-y-4">
    <span className="sr-only">Memuat dashboard</span>
    <div className="h-8 w-1/2 rounded-md bg-brand-tint motion-safe:animate-pulse" />
    <div className="h-40 rounded-card bg-brand-tint motion-safe:animate-pulse" />
  </div>;
}
