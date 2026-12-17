import { ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <>
      <header className="bg-brand">
        <div className="mx-auto flex min-h-16 max-w-300 items-center gap-2 px-4 font-heading text-2xl font-extrabold text-foreground sm:px-6">
          <ShoppingBag aria-hidden="true" size={24} />
          WiseShop
          <Link href="/masuk" className="ml-auto inline-flex min-h-11 items-center rounded-md border border-foreground px-4 text-sm font-bold hover:bg-brand-tint">
            Masuk
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-300 px-4 py-8 sm:px-6">
        <section className="rounded-card border border-border bg-brand-tint p-6 sm:p-8">
          <h1 className="font-heading text-[2rem] leading-tight font-extrabold tracking-tight sm:text-[2.5rem]">
            Belanja dengan WiseAI
          </h1>
          <p className="mt-3 max-w-prose text-base text-foreground">
            Marketplace untuk elektronik, buku, dan jam tangan. Katalog sedang
            disiapkan.
          </p>
        </section>
      </main>
    </>
  );
}
