import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/storefront/product-grid";
import { StoreRating } from "@/components/storefront/store-rating";
import { Badge } from "@/components/ui/controls";
import { Breadcrumb, Pagination } from "@/components/ui/navigation";
import { pageInput, slugInput } from "@/lib/catalog-input";
import { approvedStore, getStoreRating, searchProducts } from "@/server/products";

async function Store({ params, searchParams }: PageProps<"/toko/[slug]">) {
  const [route, query] = await Promise.all([params, searchParams]);
  const slug = slugInput.safeParse(route.slug);
  if (!slug.success) notFound();
  const store = await approvedStore(slug.data);
  if (!store) notFound();
  const page = pageInput.parse(query.halaman);
  const [{ items, hasNext }, rating] = await Promise.all([
    searchProducts({ storeId: store.id, page }),
    getStoreRating(store.id),
  ]);
  return <div className="space-y-4 pt-4 lg:pt-0">
    <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: store.name }]} />
    <section className="flex flex-wrap items-start gap-4 rounded-card border border-border bg-card p-4 lg:p-6">
      {store.logoUrl?.startsWith("/products/") && <Image src={store.logoUrl} alt="" width={80} height={80} className="size-20 rounded-full object-contain" />}
      <div className="min-w-0 flex-1 space-y-2">
        <Badge>Toko Terverifikasi</Badge>
        <h1 className="font-heading text-headline font-extrabold wrap-anywhere">{store.name}</h1>
        <p className="text-sm text-muted-foreground">{store.city}</p><p className="text-sm">{store.description}</p>
        <StoreRating {...rating} />
      </div>
    </section>
    <h2 className="font-heading text-section font-bold">Produk Toko</h2>
    <ProductGrid products={items} />
    {(page > 1 || hasNext) && <Pagination current={page} hasNext={hasNext && page < 1000} hrefFor={(target) => "/toko/" + slug.data + "?halaman=" + target} />}
  </div>;
}

export default function StorePage(props: PageProps<"/toko/[slug]">) {
  return <div data-stitch-canvas="1280"><Suspense fallback={<ProductGridSkeleton />}><Store {...props} /></Suspense></div>;
}
