import { getSessionCookie } from "better-auth/cookies";
import { and, eq } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/components/storefront/product-detail";
import { ProductGridSkeleton, RatingStars } from "@/components/storefront/product-grid";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { Badge, buttonClass } from "@/components/ui/controls";
import { Breadcrumb } from "@/components/ui/navigation";
import { getDb } from "@/db";
import { wishlists } from "@/db/schema";
import { getUser } from "@/lib/access";
import { slugInput } from "@/lib/catalog-input";
import { getProduct } from "@/server/products";
import specifications from "../../../../../data/stitch-product-specifications.json";

const stitchSpecifications: Record<string, string[][]> = specifications;

async function WishlistControl({ slug, productId }: { slug: string; productId: number }) {
  const request = await headers();
  const account = getSessionCookie(request) ? await getUser(request) : null;
  if (!account) return <Link href={"/masuk?lanjut=" + encodeURIComponent("/produk/" + slug)} className={buttonClass("outline")}>Masuk untuk Menyimpan</Link>;
  if (account.role === "admin") return null;
  const [item] = await getDb().select({ id: wishlists.id }).from(wishlists)
    .where(and(eq(wishlists.userId, account.id), eq(wishlists.productId, productId))).limit(1);
  return <WishlistButton slug={slug} initial={!!item} />;
}

async function Detail({ params }: PageProps<"/produk/[slug]">) {
  const parsed = slugInput.safeParse((await params).slug);
  if (!parsed.success) notFound();
  const product = await getProduct(parsed.data);
  if (!product) notFound();
  const stitch = stitchSpecifications[product.slug];
  return <div className="space-y-4 pt-4 pb-14 lg:pt-0 lg:pb-0">
    <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: product.category, href: "/kategori/" + product.categorySlug }, { label: product.name }]} />
    <ProductDetail product={product} />
    <div className="flex flex-wrap gap-2">
      <WishlistControl slug={product.slug} productId={product.id} />
      <Link href={"/bandingkan?p=" + encodeURIComponent(product.slug)} className={buttonClass("outline", "lg:hidden")}>Bandingkan Produk</Link>
    </div>
    <section className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-card p-4">
      {product.storeLogo?.startsWith("/products/") && <Image src={product.storeLogo} alt="" width={48} height={48} className="size-12 rounded-full object-contain" />}
      <div className="min-w-0 flex-1">
        <h2 className="font-heading text-section font-bold">{product.storeName}</h2>
        <p className="text-sm text-muted-foreground">{product.city}</p>
      </div>
      <Badge>Terverifikasi</Badge>
      <Link href={"/toko/" + product.storeSlug} className={buttonClass("outline")}>Kunjungi Toko</Link>
    </section>
    <Link href={"/wiseai?q=" + encodeURIComponent("Apa spesifikasi " + product.name + "?")}
      className="flex min-h-11 items-center gap-2 rounded-card border border-brand-dark bg-card px-4 font-bold text-brand-dark">
      Tanya WiseAI tentang produk ini
    </Link>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
      <section className="min-w-0 space-y-3 rounded-card border border-border bg-card p-4">
        <h2 className="font-heading text-section font-bold">Spesifikasi</h2>
        {stitch?.length ? <dl>{stitch.map(([label, value], index) => <div key={index} className="grid grid-cols-2 gap-3 border-b border-border py-2 text-sm">
          <dt className="text-muted-foreground wrap-anywhere">{label}</dt><dd className="text-right font-medium wrap-anywhere">{value}</dd>
        </div>)}</dl> : null}
        {product.specs.length ? <details open={!stitch}><summary className="cursor-pointer text-sm font-bold">Spesifikasi katalog</summary>
          <dl>{product.specs.map(({ key, label, value }) => <div key={key} className="grid grid-cols-2 gap-3 border-b border-border py-2 text-sm">
          <dt className="text-muted-foreground wrap-anywhere">{label}</dt><dd className="text-right font-medium wrap-anywhere">{value}</dd>
        </div>)}</dl></details> : !stitch && <p className="text-sm text-muted-foreground">Spesifikasi belum tersedia.</p>}
        <h2 className="font-heading text-section font-bold">Deskripsi Produk</h2>
        <p className="text-sm whitespace-pre-line wrap-anywhere">{product.description}</p>
      </section>
      <section className="min-w-0 space-y-3 rounded-card border border-border bg-card p-4">
        <h2 className="font-heading text-section font-bold">Ulasan Pembeli</h2>
        {product.feedback.length ? product.feedback.map((review) => <article key={review.id} className="space-y-1 border-t border-border pt-3 text-sm">
          <h3 className="font-semibold">{review.name.split(" ")[0]}</h3><RatingStars rating={review.rating} />
          <p className="whitespace-pre-line wrap-anywhere">{review.body}</p>
        </article>) : <p className="text-sm text-muted-foreground">Belum ada ulasan.</p>}
      </section>
    </div>
  </div>;
}

export default function ProductPage(props: PageProps<"/produk/[slug]">) {
  return <div data-stitch-canvas="1280"><Suspense fallback={<ProductGridSkeleton />}><Detail {...props} /></Suspense></div>;
}
