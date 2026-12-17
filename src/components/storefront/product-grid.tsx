import Image from "next/image";
import Link from "next/link";
import type { ProductSummary } from "@/server/products";
import { formatRupiah } from "@/lib/utils";
import { Badge, buttonClass } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";
import { CarouselTrack } from "./carousel-track";

const grid = "grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4";
const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

export function RatingStars({ rating }: { rating: number }) {
  return <span aria-label={"Rating " + number.format(rating) + " dari 5"} className="inline-flex shrink-0 items-center gap-0.5">
    <Icon name="star" className="!text-xs text-warning" />{rating > 0 ? number.format(rating) : "—"}
  </span>;
}

export function PriceTag({ price, original }: { price: number; original?: number | null }) {
  return <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
    <strong className={original ? "text-base text-promo" : "text-base"}>{formatRupiah(price)}</strong>
    {original && <del className="text-xs text-muted-foreground">{formatRupiah(original)}</del>}
  </div>;
}

export function ProductCard({ product }: { product: ProductSummary }) {
  const discount = product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  return <article className="flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-card shadow-card motion-safe:transition-colors hover:border-brand">
    <Link href={"/produk/" + product.slug} aria-label={product.name} className="relative block aspect-square border-b border-border bg-card p-2 sm:p-3">
      {product.image ? (
        <div className="relative size-full">
          <Image src={product.image.url} alt={product.image.altText} fill
            sizes="(min-width: 1024px) 16vw, (min-width: 768px) 24vw, (min-width: 640px) 32vw, 48vw" className="object-contain" />
        </div>
      ) : <div className="grid size-full place-items-center text-muted-foreground"><Icon name="inventory_2" /></div>}
      {discount > 0 && <Badge tone="promo" className="absolute top-0 left-0 rounded-none rounded-br-md bg-primary text-primary-foreground">{discount}%</Badge>}
    </Link>
    <div className="flex flex-1 flex-col p-2.5 sm:p-3">
      <div className="mb-2 min-h-11 min-w-0 text-sm">
        <Dialog title={product.name} trigger={<span className="line-clamp-2 break-words">{product.name}</span>}
          triggerClassName="flex min-h-11 w-full items-start text-left hover:underline">
          <div className="mt-4 grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-4">
            {product.image ? <Image src={product.image.url} alt={product.image.altText} width={80} height={80} className="size-20 object-contain" /> : <Icon name="inventory_2" />}
            <div className="space-y-2">
              <PriceTag price={product.price} original={product.compareAtPrice} />
              <p className="break-words text-sm text-muted-foreground">{product.storeName} · {product.city}</p>
              <p className="text-sm"><RatingStars rating={product.rating} /> · {number.format(product.soldCount)} terjual</p>
            </div>
          </div>
          <Link href={"/produk/" + product.slug} prefetch={false} className={buttonClass("ghost", "mt-3 px-0")}>Detail produk</Link>
        </Dialog>
      </div>
      <div className="mt-auto">
        <PriceTag price={product.price} original={product.compareAtPrice} />
        <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
          <RatingStars rating={product.rating} /><span aria-hidden="true">·</span><span>{number.format(product.soldCount)} terjual</span>
          <span className="min-w-0 break-words sm:ml-auto">{product.city}</span>
        </p>
      </div>
    </div>
  </article>;
}

export function ProductGrid({ products, empty = "Belum ada produk" }: { products: ProductSummary[]; empty?: string }) {
  return products.length > 0 ? <div className={grid}>{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    : <EmptyState title={empty} />;
}

export function ProductCarousel({ products, label, empty = "Belum ada produk" }: { products: ProductSummary[]; label: string; empty?: string }) {
  return products.length ? <CarouselTrack label={label}>
    {products.map((product) => <div key={product.id}
      className="grid min-w-0 shrink-0 basis-[calc((100%_-_0.75rem)/2)] snap-start sm:basis-[calc((100%_-_1.5rem)/3)] md:basis-[calc((100%_-_2.25rem)/4)] xl:basis-[calc((100%_-_3rem)/5)]">
      <ProductCard product={product} />
    </div>)}
  </CarouselTrack> : <EmptyState title={empty} />;
}

export function ProductGridSkeleton() {
  return <div role="status" className={grid}>
    <span className="sr-only">Memuat produk</span>
    {Array.from({ length: 5 }, (_, index) => (
      <div key={index} className={index > 1 ? "hidden sm:block" : undefined}>
        <Skeleton className="aspect-square" />
        <Skeleton className="mt-2 h-10" />
      </div>
    ))}
  </div>;
}
