"use client";

import { ImagePlus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useFormStatus } from "react-dom";
import { saveSellerProduct } from "@/app/penjual/actions";
import { DashboardPanel } from "@/components/dashboard/dashboard-panel";
import { SellerNotice } from "@/components/dashboard/seller-ui";
import { Button, Input, Select, buttonClass } from "@/components/ui/controls";
import type { sellerCategories, sellerProduct } from "@/server/seller";

type Category = Awaited<ReturnType<typeof sellerCategories>>[number];
type Product = NonNullable<Awaited<ReturnType<typeof sellerProduct>>>;
type VariantRow = { key: string; variant?: Product["variants"][number] };

const field = "grid min-w-0 gap-1.5 text-sm font-semibold";
const photoTypes = ["image/jpeg", "image/png", "image/webp"];

function SaveProduct() {
  const { pending } = useFormStatus();
  return <Button type="submit" loading={pending}>{pending ? "Menyimpan…" : "Simpan Produk"}</Button>;
}

export function SellerProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [categoryId, setCategoryId] = useState<number | "">(product?.categoryId ?? "");
  const [rows, setRows] = useState<VariantRow[]>(() => product?.variants.length
    ? product.variants.map((variant) => ({ key: `saved-${variant.id}`, variant }))
    : [{ key: "first" }]);
  const variantKey = useRef(1);
  const [preview, setPreview] = useState<string>();
  const [photoError, setPhotoError] = useState("");
  const [specsByCategory, setSpecsByCategory] = useState<Record<number, Record<string, string>>>(() => product
    ? { [product.categoryId]: Object.fromEntries(product.specs.map(({ specKey, specValue }) => [specKey, specValue])) } : {});
  const category = categories.find(({ id }) => id === categoryId);
  const originalImage = product?.images.find(({ url }) => url.startsWith("/products/") && !url.includes(".."));
  const photoUrl = preview ?? originalImage?.url;

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview); };
  }, [preview]);

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const error = file && (!photoTypes.includes(file.type) || !file.size || file.size > 750_000)
      ? "Pilih gambar JPEG, PNG, atau WebP hingga 750 KB." : "";
    event.target.setCustomValidity(error);
    setPhotoError(error);
    setPreview(!error && file ? URL.createObjectURL(file) : undefined);
  }

  return <form action={saveSellerProduct} className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(15rem,18rem)]">
    {product && <input type="hidden" name="id" value={product.id} />}
    <div className="grid min-w-0 gap-5">
      <DashboardPanel title="Informasi Produk">
        <div className="grid gap-4 p-4 sm:grid-cols-2 lg:p-6">
          <label className={field}>Nama produk
            <Input name="name" required minLength={2} maxLength={160} defaultValue={product?.name} />
          </label>
          <label className={field}>Kategori
            <Select name="categoryId" required value={categoryId} onChange={(event) => setCategoryId(Number(event.target.value) || "")}>
              <option value="" disabled>Pilih kategori</option>
              {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </label>
          <label className={field + " sm:col-span-2"}>Deskripsi
            <textarea className="min-h-32 w-full resize-y rounded-md border border-border bg-card px-3 py-2.5 text-sm font-normal"
              name="description" required minLength={10} maxLength={4000} defaultValue={product?.description} />
          </label>
        </div>
      </DashboardPanel>
      <DashboardPanel title="Spesifikasi">
        {category?.specFields?.length ? <div className="grid gap-4 p-4 sm:grid-cols-2 lg:p-6">
          {category.specFields.map((spec) => <label key={spec.key} className={field}>
            {spec.label}{spec.unit ? ` (${spec.unit})` : ""}
            <Input name={`spec-${spec.key}`} inputMode={spec.type === "number" ? "decimal" : undefined} maxLength={255}
              value={specsByCategory[category.id]?.[spec.key] ?? ""}
              onChange={(event) => {
                const value = event.target.value;
                setSpecsByCategory((previous) => ({ ...previous, [category.id]: { ...previous[category.id], [spec.key]: value } }));
              }} />
          </label>)}
        </div> : <p className="p-4 text-sm text-muted-foreground lg:p-6">{category ? "Kategori ini tidak memiliki atribut khusus." : "Pilih kategori untuk melihat atribut produk."}</p>}
      </DashboardPanel>
      <DashboardPanel title="Varian dan Stok" action={<span className="text-xs text-muted-foreground">{rows.length}/8 varian</span>}>
        <div className="grid gap-4 p-4 lg:p-6">
          <p className="text-sm text-muted-foreground">Harga katalog mengikuti varian aktif termurah.</p>
          {rows.map(({ key, variant }, index) => <fieldset key={key} className="min-w-0 rounded-md border border-border px-3 pt-2 pb-3">
            <legend className="px-1 text-sm font-semibold">Varian {index + 1}</legend>
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,.65fr)_auto] sm:items-end">
              <input type="hidden" name="variantId" value={variant?.id ?? ""} />
              <label className={field + " col-span-2 sm:col-span-1"}>Nama varian
                <Input name="variantName" maxLength={160} defaultValue={variant?.name} required />
              </label>
              <label className={field}>Harga (Rp)
                <Input type="number" name="variantPrice" min={1} max={100_000_000} defaultValue={variant?.price} required />
              </label>
              <label className={field}>Stok fisik
                <Input type="number" name="variantStock" min={0} max={100_000} defaultValue={variant?.stock ?? 0} required />
              </label>
              <Button variant="ghost" className="col-span-2 justify-self-start px-2 sm:col-span-1" disabled={rows.length === 1}
                aria-label={`Hapus varian ${index + 1}`} onClick={() => setRows((current) => current.filter((row) => row.key !== key))}>
                <Trash2 aria-hidden="true" className="size-4" /><span className="sm:sr-only">Hapus varian</span>
              </Button>
            </div>
          </fieldset>)}
          <Button variant="outline" className="justify-self-start" disabled={rows.length >= 8}
            onClick={() => {
              const key = `new-${variantKey.current++}`;
              setRows((current) => [...current, { key }]);
            }}><Plus aria-hidden="true" className="size-4" /> Tambah Varian</Button>
        </div>
      </DashboardPanel>
    </div>
    <div className="grid min-w-0 gap-5">
      <DashboardPanel title="Foto Produk">
        <div className="grid gap-3 p-4">
          <div className="relative grid aspect-square max-h-56 place-items-center overflow-hidden rounded-md border border-border bg-muted">
            {photoUrl ? <Image src={photoUrl} alt={preview ? "Pratinjau foto produk" : originalImage?.altText || "Foto produk"} fill sizes="(min-width: 1280px) 270px, 90vw" className="object-contain p-3" unoptimized={!!preview} />
              : <ImagePlus aria-hidden="true" className="size-8 text-brand-dark" />}
          </div>
          <label className={field}>{originalImage ? "Ganti foto produk" : "Unggah foto produk"}
            <Input type="file" name="photo" accept={photoTypes.join(",")} required={!product} aria-invalid={!!photoError}
              aria-describedby="seller-photo-hint" onChange={selectPhoto} className="min-h-11 py-2 file:mr-2 file:font-semibold file:text-brand-dark" />
          </label>
          <p id="seller-photo-hint" className="text-xs text-muted-foreground">JPEG, PNG, atau WebP maksimal 750 KB.</p>
          {photoError && <p role="alert" className="text-sm text-destructive">{photoError}</p>}
        </div>
      </DashboardPanel>
      <DashboardPanel title="Publikasi">
        <div className="grid gap-3 p-4">
          {product?.status === "hidden" ? <>
            <input type="hidden" name="status" value="draft" />
            <SellerNotice tone="error">Produk disembunyikan oleh admin.</SellerNotice>
          </> : <label className={field}>Status produk
            <Select name="status" defaultValue={product?.status === "active" ? "active" : "draft"}>
              <option value="draft">Draf</option><option value="active">Aktif di toko</option>
            </Select>
          </label>}
        </div>
      </DashboardPanel>
    </div>
    <div className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 rounded-t-card border border-border bg-card p-3 sm:rounded-card xl:col-span-2">
      <Link href="/penjual/produk" className={buttonClass("outline")}>Batal</Link><SaveProduct />
    </div>
  </form>;
}
