"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { saveSellerProduct } from "@/app/penjual/actions";
import { Button, Input, Select } from "@/components/ui/controls";
import type { sellerCategories, sellerProduct } from "@/server/seller";

type Category = Awaited<ReturnType<typeof sellerCategories>>[number];
type Product = NonNullable<Awaited<ReturnType<typeof sellerProduct>>>;

function SaveProduct() {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan Produk"}</Button>;
}

export function SellerProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories[0]?.id);
  const [extraVariants, setExtraVariants] = useState(product ? 0 : 1);
  const category = categories.find(({ id }) => id === categoryId);
  const initialVariants = product?.variants ?? [];
  const variants = [...initialVariants, ...Array.from({ length: extraVariants }, () => undefined)];

  return <form action={saveSellerProduct} className="grid gap-4">
    {product && <input type="hidden" name="id" value={product.id} />}
    <section className="grid gap-3 rounded-card border border-border bg-card p-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Nama produk <Input name="name" required maxLength={160} defaultValue={product?.name} /></label>
      <label className="grid gap-1 text-sm">Harga dasar <Input name="price" type="number" min={1} max={100_000_000} required defaultValue={product?.price} /></label>
      <label className="grid gap-1 text-sm">Kategori <Select name="categoryId" value={categoryId}
        onChange={(event) => setCategoryId(Number(event.target.value))}>
        {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </Select></label>
      <label className="grid gap-1 text-sm">Status <Select name="status" defaultValue={product?.status === "active" ? "active" : "draft"}>
        <option value="draft">Draf</option><option value="active">Aktif</option>
      </Select></label>
      {product?.status === "hidden" && <p className="text-sm text-promo sm:col-span-2">Produk disembunyikan oleh admin.</p>}
      <label className="grid gap-1 text-sm sm:col-span-2">Deskripsi
        <textarea className="min-h-24 rounded-md border border-border p-2" name="description" required minLength={10} maxLength={4000} defaultValue={product?.description} />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">{product ? "Ganti foto produk" : "Foto produk"} (JPEG, PNG, atau WebP hingga 750 KB)
        <Input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required={!product} />
      </label>
    </section>
    {!!category?.specFields?.length && <section key={categoryId} className="grid gap-3 rounded-card border border-border bg-card p-4 sm:grid-cols-2">
      <h2 className="font-heading text-section font-bold sm:col-span-2">Spesifikasi</h2>
      {category.specFields.map((field) => <label key={field.key} className="grid gap-1 text-sm">
        {field.label}{field.unit ? ` (${field.unit})` : ""}
        <Input name={`spec-${field.key}`} type={field.type} step={field.type === "number" ? "any" : undefined}
          maxLength={255} defaultValue={product?.specs.find(({ specKey }) => specKey === field.key)?.specValue} />
      </label>)}
    </section>}
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Varian dan Stok</h2>
      {product && <p className="text-sm text-muted-foreground">Kosongkan nama varian untuk menonaktifkannya.</p>}
      {variants.map((variant, index) => <div key={variant?.id ?? `new-${index}`} className="grid gap-2 border-t border-border pt-3 sm:grid-cols-3">
        <input type="hidden" name="variantId" value={variant?.id ?? ""} />
        <label className="grid gap-1 text-sm">Nama varian {index + 1}
          <Input name="variantName" maxLength={160} defaultValue={variant?.name} required={!product && index === 0} />
        </label>
        <label className="grid gap-1 text-sm">Harga
          <Input type="number" name="variantPrice" min={1} max={100_000_000} defaultValue={variant?.price} />
        </label>
        <label className="grid gap-1 text-sm">Stok
          <Input type="number" name="variantStock" min={0} max={100_000} defaultValue={variant?.stock ?? 0} />
        </label>
      </div>)}
      <Button type="button" variant="outline" className="justify-self-start" disabled={variants.length >= 8}
        onClick={() => setExtraVariants((current) => current + 1)}>Tambah Varian</Button>
    </section>
    <div className="justify-self-start"><SaveProduct /></div>
  </form>;
}
