import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { Button, Input, Select, buttonClass } from "@/components/ui/controls";
import { Breadcrumb, Pagination } from "@/components/ui/navigation";
import { moneyInput, numericSpec, pageInput, searchTerm, slugInput, sortInput, type CatalogQuery } from "@/lib/catalog-input";
import { categoryTreeIds, getCategories, searchProducts, sortOptions, storeCities } from "@/server/products";
import { ProductGrid } from "./product-grid";
import { CatalogFilters } from "./catalog-filters";

export async function CatalogList({ query, categorySlug }: { query: CatalogQuery; categorySlug?: string }) {
  await connection();
  const categories = await getCategories();
  const category = slugInput.safeParse(categorySlug ?? query.kategori).data;
  const selected = categories.find(({ slug }) => slug === category);
  if (categorySlug && !selected) notFound();
  const cities = await storeCities();
  const term = searchTerm.safeParse(query.q).data ?? "";
  const min = moneyInput.safeParse(query.min).data;
  const max = moneyInput.safeParse(query.max).data;
  const rating = z.coerce.number().min(1).max(5).safeParse(query.rating).data;
  const sort = sortInput.parse(query.urut);
  const page = pageInput.parse(query.halaman);
  const city = typeof query.lokasi === "string" && cities.includes(query.lokasi) ? query.lokasi : "";
  const fields = selected?.fields ?? [];
  const specs = fields.flatMap(({ key, type }) => {
    const raw = query["s_" + key];
    const parsed = (type === "number" ? numericSpec : z.string().trim().min(1).max(255)).safeParse(raw);
    return parsed.success ? [{ key, value: parsed.data }] : [];
  });
  const invalidRange = min !== undefined && max !== undefined && min > max;
  const list = invalidRange ? { items: [], hasNext: false } : await searchProducts({
    query: term, min, max, rating, city, specs, sort, page,
    categoryIds: selected ? categoryTreeIds(selected, categories) : category ? [] : undefined,
  });
  const path = categorySlug ? "/kategori/" + categorySlug : "/cari";
  function hrefFor(target: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (key !== "halaman" && typeof value === "string" && value) params.set(key, value);
    }
    if (target > 1) params.set("halaman", String(target));
    return path + "?" + params;
  }

  return <div className="space-y-4 pt-4 lg:pt-0">
    <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: selected?.name ?? "Pencarian" }]} />
    <h1 className="font-heading text-headline font-extrabold wrap-anywhere">
      {term ? "Hasil pencarian “" + term + "”" : selected?.name ?? "Semua Produk"}
    </h1>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[15rem_minmax(0,1fr)]">
      <CatalogFilters><form action={path} className="space-y-3 self-start rounded-card border border-border bg-card p-4 text-sm">
        <h2 className="font-heading text-section font-bold">Filter Pencarian</h2>
        {term && <input type="hidden" name="q" value={term} />}
        <label className="grid gap-1">Kategori
          <Select name={categorySlug ? undefined : "kategori"} defaultValue={selected?.slug ?? ""} disabled={!!categorySlug}>
            <option value="">Semua Kategori</option>
            {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
          </Select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="grid min-w-0 gap-1">Harga Min<Input name="min" defaultValue={min} inputMode="numeric" pattern="[0-9]{1,10}" placeholder="Rp" /></label>
          <label className="grid min-w-0 gap-1">Harga Maks<Input name="max" defaultValue={max} inputMode="numeric" pattern="[0-9]{1,10}" placeholder="Rp" /></label>
        </div>
        <label className="grid gap-1">Rating minimum
          <Select name="rating" defaultValue={rating ?? ""}>
            <option value="">Semua Rating</option>
            {[3, 4, 4.5, 5].map((number) => <option key={number} value={number}>{number} bintang</option>)}
          </Select>
        </label>
        <label className="grid gap-1">Lokasi
          <Select name="lokasi" defaultValue={city}><option value="">Semua Lokasi</option>
            {cities.map((value) => <option key={value}>{value}</option>)}</Select>
        </label>
        {fields.length > 0 && <fieldset className="grid gap-2 border-t border-border pt-3">
          <legend className="font-semibold">Spesifikasi</legend>
          {fields.map(({ key, label, type, unit }) => <label key={key} className="grid gap-1">
            {label}{type === "number" ? " minimum" : ""}{unit ? " (" + unit + ")" : ""}
            <Input name={"s_" + key} defaultValue={specs.find((spec) => spec.key === key)?.value}
              inputMode={type === "number" ? "decimal" : undefined} maxLength={255} />
          </label>)}
        </fieldset>}
        <label className="grid gap-1">Urutkan
          <Select name="urut" defaultValue={sort}>
            {Object.entries(sortOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </label>
        {invalidRange && <p role="alert" className="text-destructive">Harga minimum melebihi harga maksimum.</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary">Terapkan</Button>
          <Link href={term ? path + "?q=" + encodeURIComponent(term) : path} className={buttonClass("ghost")}>Reset</Link>
        </div>
      </form></CatalogFilters>
      <div className="min-w-0 space-y-4">
        <ProductGrid products={list.items} empty="Produk tidak ditemukan" />
        {(page > 1 || list.hasNext) && <Pagination current={page} hasNext={list.hasNext && page < 1000} hrefFor={hrefFor} />}
      </div>
    </div>
  </div>;
}
