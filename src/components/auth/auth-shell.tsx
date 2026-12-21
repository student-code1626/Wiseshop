import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/controls";
import { Skeleton } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";

export const authLink = "inline-flex min-h-11 items-center text-xs font-semibold text-brand-dark hover:underline";
export const authInput = "min-h-11 w-full min-w-0 rounded-md border border-border bg-card px-3 text-sm";
export const authPrimary = buttonClass("primary", "w-full");
export const authSecondary = buttonClass("outline", "text-foreground");

export function AuthShell({ children, back }: { children: ReactNode; back?: ReactNode }) {
  return (
    <div data-stitch-canvas="1280" className="flex min-h-dvh flex-col">
      <header className="border-b border-border bg-card">
        <div className="flex min-h-14 w-full items-center justify-between gap-3 px-4 md:px-14">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-heading text-headline font-extrabold text-brand-dark">
            <Icon name="shopping_bag" className="!text-[1.75rem]" />
            WiseShop
          </Link>
          {back}
        </div>
      </header>
      <main className="grid flex-1 place-items-center px-4 py-6 sm:py-8">
        <section className="w-full max-w-[27.5rem] rounded-card border border-border bg-card p-6 shadow-card">
          {children}
        </section>
      </main>
    </div>
  );
}

export function AuthLoading() {
  return (
    <AuthShell>
      <div role="status" className="space-y-4">
        <span className="sr-only">Memuat halaman</span>
        <Skeleton className="mx-auto h-8 w-2/3" />
        <Skeleton className="h-11" />
        <Skeleton className="h-11" />
      </div>
    </AuthShell>
  );
}
