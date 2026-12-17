"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { addCartItem } from "@/app/(storefront)/cart-actions";
import { Badge, Button, Input, Select, buttonClass } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { formatRupiah } from "@/lib/utils";
import type { getProduct } from "@/server/products";
import { RatingStars } from "./product-grid";

type Product = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

export function ProductDetail({ product }: { product: Product }) {
  const [photo, setPhoto] = useState(0);
  const [variantId, setVariantId] = useState(product.variants[0]?.id);
  const [quantity, setQuantity] = useState(1);
  const image = product.images[photo];
  const variant = product.variants.find(({ id }) => id === variantId);
  const price = variant?.price ?? product.price;
  const original = product.compareAtPrice && product.compareAtPrice > price ? product.compareAtPrice : null;

  return <>
    <div className="grid min-w-0 gap-4 rounded-card border border-border bg-card p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-6 lg:p-6">
      <section aria-label="Galeri produk" className="space-y-3">
        <div className="relative aspect-square overflow-hidden rounded-image border border-border bg-card">
          {image ? <Image src={image.url} alt={image.altText} fill sizes="(min-width: 1024px) 42vw, 95vw" className="object-contain" />
            : <div className="grid size-full place-items-center text-muted-foreground"><Icon name="inventory_2" /></div>}
          {image && product.images.length > 1 && <Badge tone="neutral" className="absolute right-2 bottom-2 rounded-full">{photo + 1} / {product.images.length}</Badge>}
        </div>
        {product.images.length > 1 && <div className="flex flex-wrap gap-2">
          {product.images.map((item, index) => <button key={index} type="button" aria-pressed={index === photo}
            aria-label={"Tampilkan foto " + (index + 1)} onClick={() => setPhoto(index)}
            className="relative size-14 overflow-hidden rounded-md border border-border aria-pressed:border-brand-dark">
            <Image src={item.url} alt="" fill sizes="56px" className="object-contain" />
          </button>)}
        </div>}
      </section>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="order-first flex flex-wrap items-baseline gap-2 tabular-nums lg:order-0 lg:rounded-card lg:bg-muted lg:p-3">
          <p className="font-heading text-headline font-extrabold text-promo">{formatRupiah(price)}</p>
          {original && <del className="text-sm text-muted-foreground">{formatRupiah(original)}</del>}
        </div>
        <h1 className="font-heading text-section font-extrabold wrap-anywhere lg:-order-2 lg:text-headline">{product.name}</h1>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground lg:-order-1"><RatingStars rating={product.rating} /> · Terjual {product.soldCount}</p>
        <label className="grid gap-1 border-t border-border pt-3 text-sm">
          Pilih Varian
          <Select value={variantId ?? ""} onChange={(event) => { setVariantId(Number(event.target.value)); setQuantity(1); }} disabled={!product.variants.length}>
            {product.variants.length ? product.variants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)
              : <option value="">Belum ada varian</option>}
          </Select>
        </label>
        <p className="text-sm" aria-live="polite">{variant?.stock ? "Stok " + variant.stock + " buah" : "Stok habis"}</p>
        <p className="border-t border-border pt-3 text-sm">Dikirim dari <strong>{product.city}</strong></p>
        {!!variant?.stock && <label className="flex items-center gap-3 text-sm">
          Kuantitas
          <Input className="w-20" name="quantity" form="product-cart" type="number" min={1} max={Math.min(variant.stock, 99)}
            value={quantity || ""} onChange={(event) => setQuantity(Number(event.target.value))} required />
        </label>}
        <form id="product-cart" action={addCartItem} className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 grid grid-cols-2 gap-2 border-t border-border bg-card p-2 lg:static lg:flex lg:flex-wrap lg:border-0 lg:p-0">
          <input name="slug" type="hidden" value={product.slug} />
          <input name="variantId" type="hidden" value={variant?.id ?? ""} />
          <Button type="submit" name="intent" value="add" variant="outline" disabled={!variant?.stock}>+ Keranjang</Button>
          <Button type="submit" name="intent" value="buy" disabled={!variant?.stock}>Beli Sekarang</Button>
          <Link href={"/bandingkan?p=" + encodeURIComponent(product.slug)} className={buttonClass("outline", "hidden lg:inline-flex")}>Bandingkan</Link>
        </form>
      </div>
    </div>
  </>;
}
