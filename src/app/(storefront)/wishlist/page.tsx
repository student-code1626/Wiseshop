import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductCard, ProductGridSkeleton } from "@/components/storefront/product-grid";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { buttonClass } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/feedback";
import { Breadcrumb, Pagination } from "@/components/ui/navigation";
import { requireUser } from "@/lib/access";
import { pageInput } from "@/lib/catalog-input";
import { searchProducts } from "@/server/products";

async function Wishlist({ searchParams }: PageProps<"/wishlist">) {
  const [account, query] = await Promise.all([requireUser(), searchParams]);
  if (account.role === "admin") notFound();
  const page = pageInput.parse(query.halaman);
  const { items, hasNext } = await searchProducts({ userId: account.id, page });
  return <div className="space-y-4 pt-4 lg:pt-0">
    <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: "Akun", href: "/akun" }, { label: "Wishlist" }]} />
    <h1 className="font-heading text-headline font-extrabold">Wishlist Saya</h1>
    {items.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => <div key={item.id} className="min-w-0 space-y-2">
        <ProductCard product={item} /><WishlistButton slug={item.slug} initial />
      </div>)}
    </div> : <EmptyState title="Belum ada produk di wishlist"><Link href="/cari" className={buttonClass("outline")}>Jelajahi Produk</Link></EmptyState>}
    {(page > 1 || hasNext) && <Pagination current={page} hasNext={hasNext && page < 1000} hrefFor={(target) => "/wishlist?halaman=" + target} />}
  </div>;
}

export default function WishlistPage(props: PageProps<"/wishlist">) {
  return <div data-stitch-canvas="1280"><Suspense fallback={<ProductGridSkeleton />}><Wishlist {...props} /></Suspense></div>;
}
