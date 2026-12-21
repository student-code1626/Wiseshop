import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { CategoryGrid } from "@/components/storefront/category-grid";
import { HomeHero } from "@/components/storefront/home-hero";
import { ProductCarousel, ProductGridSkeleton } from "@/components/storefront/product-grid";
import { buttonClass } from "@/components/ui/controls";
import { CopyCode } from "@/components/ui/copy-code";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";

import { formatRupiah } from "@/lib/utils";
import { offerLabel } from "@/lib/checkout-offers";
import { getHome } from "@/server/home";
import { pageInput, searchTerm, slugInput } from "@/lib/catalog-input";

const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });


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
  const text = searchTerm.safeParse(query.q).data;
  const category = slugInput.safeParse(query.kategori).data;
  if (text || category) {
    const params = new URLSearchParams();
    if (text) params.set("q", text);
    if (category) params.set("kategori", category);
    const page = pageInput.parse(query.halaman);
    if (page > 1) params.set("halaman", String(page));
    redirect("/cari?" + params);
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
                <h3 className="text-sm font-semibold">{offerLabel(voucher)}</h3>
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
      <ProductCarousel products={data.featured} label="Untuk Kamu" interval={5000} />
    </Section>
    <Section id="toko" title="Toko Terverifikasi Pilihan" className="order-5 lg:order-4">
      {data.verifiedStores.length > 0 ? <div className="grid gap-3 md:grid-cols-3 lg:gap-4">
        {data.verifiedStores.map((store) => <article key={store.id} className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-card p-4">
          {store.logoUrl?.startsWith("/products/") && <Image src={store.logoUrl} alt="" width={48} height={48} className="size-12 shrink-0 rounded-full object-contain" />}
          <div className="min-w-0">
            <h3 className="break-words text-sm font-semibold"><Link href={"/toko/" + store.slug} className="hover:underline">{store.name}</Link></h3>
            <p className="text-xs text-muted-foreground">{store.city}</p>
          </div>
        </article>)}
      </div> : <EmptyState title="Belum ada toko terverifikasi" />}
    </Section>
    <Section id="flash-sale" title="Flash Sale" icon="local_fire_department" className="order-4 lg:order-5">
      <ProductCarousel products={data.discounts} label="Flash Sale" interval={5500} empty="Belum ada produk diskon" />
    </Section>
    <Section id="terbaru" title="Produk Terbaru" icon="new_releases" className="order-6">
      <Link href="/cari" className="text-sm font-bold text-brand-dark">Lihat semua produk</Link>
      <ProductCarousel products={data.newest} label="Produk Terbaru" interval={6000} />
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
