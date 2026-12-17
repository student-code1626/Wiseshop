import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { CategoryGrid } from "@/components/storefront/category-grid";
import { HomeHero } from "@/components/storefront/home-hero";
import { ProductGrid, ProductGridSkeleton } from "@/components/storefront/product-grid";
import { buttonClass } from "@/components/ui/controls";
import { CopyCode } from "@/components/ui/copy-code";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { Pagination } from "@/components/ui/navigation";
import { formatRupiah } from "@/lib/utils";
import { getHome, searchHome } from "@/server/home";

const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const term = z.string().trim().max(100);

function Section({ id, title, icon, className, children }: {
  id: string; title: string; icon?: string; className?: string; children: ReactNode;
}) {
  return <section id={id} aria-labelledby={id + "-title"} className={className}>
    <h2 id={id + "-title"} className="mb-3 flex items-start gap-2 font-heading text-section font-bold">
      {icon && <Icon name={icon} className="mt-0.5 text-brand-dark" />}{title}
    </h2>
    {children}
  </section>;
}

async function HomeContent({ searchParams }: PageProps<"/">) {
  await connection();
  const query = await searchParams;
  const text = term.safeParse(query.q).data ?? "";
  const category = z.string().regex(/^[a-z0-9-]{1,160}$/).safeParse(query.kategori).data ?? "";
  const page = z.coerce.number().int().min(1).max(100).safeParse(query.halaman).data ?? 1;
  const filtering = Boolean(text || category);

  if (filtering) {
    const results = await searchHome(text, category, page).catch(() => null);
    if (!results) return <HomeDataError />;
    function hrefFor(next: number) {
      const params = new URLSearchParams();
      if (text) params.set("q", text);
      if (category) params.set("kategori", category);
      if (next > 1) params.set("halaman", String(next));
      return "/?" + params + "#hasil";
    }
    return <div className="mt-6 space-y-6">
      <Section id="hasil" title={text ? "Hasil untuk “" + text + "”" : results.selected?.name ?? "Kategori"} icon="search" className="space-y-4 wrap-anywhere">
        <Link href="/" className={buttonClass("outline")}>Kembali ke beranda</Link>
        <ProductGrid products={results.items} empty="Produk tidak ditemukan" />
        {(page > 1 || results.hasNext) && <Pagination current={page} hasNext={results.hasNext && page < 100} hrefFor={hrefFor} />}
      </Section>
      <Section id="kategori" title="Kategori"><CategoryGrid categories={results.categoryList} /></Section>
    </div>;
  }

  const data = await getHome().catch(() => null);
  if (!data) return <HomeDataError />;
  return <div className="mt-6 flex flex-col gap-8">
    <Section id="voucher" title="Voucher WiseShop" className="order-3 lg:order-1">
      {data.availableVouchers.length ? (
        <div className="grid gap-3 md:grid-cols-3 lg:gap-4">
          {data.availableVouchers.map((voucher) => (
            <article key={voucher.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-card border border-dashed border-promo bg-card p-4">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-promo">{voucher.code}</p>
                <h3 className="text-sm font-semibold">Diskon {voucher.discountType === "fixed" ? formatRupiah(voucher.discountValue) : voucher.discountValue + "%"}</h3>
                <p className="text-xs text-muted-foreground">Min. {formatRupiah(voucher.minimumSubtotal)} · s/d {date.format(voucher.endsAt)}</p>
              </div>
              <CopyCode code={voucher.code} />
            </article>
          ))}
        </div>
      ) : <EmptyState title="Belum ada voucher aktif" />}
    </Section>
    <Section id="kategori" title="Kategori" className="order-2 rounded-card border border-border bg-card p-4 shadow-card">
      <CategoryGrid categories={data.categoryList} />
    </Section>
    <Section id="untuk-kamu" title="Untuk Kamu" icon="auto_awesome" className="order-1 lg:order-3">
      <ProductGrid products={data.featured} />
    </Section>
    <Section id="toko" title="Toko Terverifikasi Pilihan" className="order-5 lg:order-4">
      {data.verifiedStores.length > 0 ? <div className="grid gap-3 md:grid-cols-3 lg:gap-4">
        {data.verifiedStores.map((store) => <article key={store.id} className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-card p-4">
          {store.logoUrl?.startsWith("/products/") && <Image src={store.logoUrl} alt="" width={48} height={48} className="size-12 shrink-0 rounded-full object-contain" />}
          <div className="min-w-0">
            <h3 className="break-words text-sm font-semibold">{store.name}</h3>
            <p className="text-xs text-muted-foreground">{store.city}</p>
          </div>
        </article>)}
      </div> : <EmptyState title="Belum ada toko terverifikasi" />}
    </Section>
    <Section id="flash-sale" title="Flash Sale" icon="local_fire_department" className="order-4 lg:order-5">
      <ProductGrid products={data.discounts} empty="Belum ada produk diskon" />
    </Section>
    <Section id="terbaru" title="Produk Terbaru" icon="new_releases" className="order-6">
      <ProductGrid products={data.newest} />
    </Section>
    <section className="order-7 flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-card p-6 shadow-card">
      <h2 className="font-heading text-section font-bold">Punya barang untuk dijual? Buka toko di WiseShop.</h2>
      <Link href="/penjual/daftar" prefetch={false} className={buttonClass("outline")}>Mulai Jualan</Link>
    </section>
  </div>;
}

function HomeDataError() {
  return <div className="mt-6"><ErrorState title="Produk belum dapat dimuat">
    <p className="text-sm text-muted-foreground">Coba lagi untuk memuat katalog WiseShop.</p>
    <Link href="/" className={buttonClass("outline")} prefetch={false}>Coba lagi</Link>
  </ErrorState></div>;
}

export default function HomePage(props: PageProps<"/">) {
  return <>
    <HomeHero />
    <Suspense fallback={<div className="mt-6"><ProductGridSkeleton /></div>}><HomeContent {...props} /></Suspense>
  </>;
}
