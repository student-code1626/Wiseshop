import type { ReactNode } from "react";
import { Suspense } from "react";
import { DashboardLoading } from "./dashboard-panel";

export function AdminSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="grid gap-4">
    <h1 className="font-heading text-headline font-extrabold">{title}</h1>
    <Suspense fallback={<DashboardLoading />}>{children}</Suspense>
  </section>;
}
