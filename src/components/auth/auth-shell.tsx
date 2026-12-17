import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export const authLink = "inline-flex min-h-11 items-center font-semibold text-brand-dark hover:underline";
export const authInput = "min-h-11 w-full rounded-md border border-border bg-card px-3 text-base";
export const authPrimary = "min-h-11 w-full rounded-md bg-primary px-4 py-2 font-heading text-sm font-bold text-primary-foreground hover:bg-destructive hover:text-card disabled:cursor-wait disabled:opacity-70";
export const authSecondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-brand-dark px-4 py-2 font-heading text-sm font-bold text-brand-dark hover:underline disabled:cursor-not-allowed disabled:opacity-60";

export function AuthShell({ children, back }: { children: ReactNode; back?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-300 items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-heading text-2xl font-extrabold text-brand-dark">
            <ShoppingBag aria-hidden="true" size={24} />
            WiseShop
          </Link>
          {back}
        </div>
      </header>
      <main className="grid flex-1 place-items-center px-4 py-8 sm:py-12">
        <section className="w-full max-w-[440px] rounded-card border border-border bg-card p-6 shadow-card sm:p-8">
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
        <div className="mx-auto h-8 w-2/3 rounded-md bg-brand-tint motion-safe:animate-pulse" />
        <div className="h-11 rounded-md bg-brand-tint motion-safe:animate-pulse" />
        <div className="h-11 rounded-md bg-brand-tint motion-safe:animate-pulse" />
      </div>
    </AuthShell>
  );
}
