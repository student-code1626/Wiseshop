import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/storefront/product-grid";
import { ResumeComparison, SyncComparison } from "@/components/storefront/compare-selection";
import { Button, Input, buttonClass } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/feedback";
import { Breadcrumb } from "@/components/ui/navigation";
import { searchTerm, slugInput } from "@/lib/catalog-input";
import { formatRupiah } from "@/lib/utils";
import { compareProducts, searchProducts } from "@/server/products";

function compareHref(slugs: string[]) {
  const params = new URLSearchParams();
  for (const slug of slugs) params.append("p", slug);
  return slugs.length ? "/bandingkan?" + params : "/bandingkan?p=";
}

async function Comparison({ searchParams }: PageProps<"/bandingkan">) {
  const query = await searchParams;
  const incoming = Array.isArray(query.p) ? query.p : query.p ? [query.p] : [];
  const slugs = [...new Set(incoming.slice(0, 32).flatMap((value) => {
    const slug = slugInput.safeParse(value);
    return slug.success ? [slug.data] : [];
  }))].slice(0, 4);
  const search = searchTerm.safeParse(query.q).data ?? "";
  const [items, suggestions] = await Promise.all([
    compareProducts(slugs),
    search ? searchProducts({ query: search }, 8) : { items: [] },
  ]);
  const keys = items.map(({ slug }) => slug);
  const fields = new Map(items.flatMap(({ specs }) => specs.map(({ key, label }) => [key, label] as const)));
  const attributes = [
    { label: "Harga", values: items.map(({ price }) => formatRupiah(price)) },
    { label: "Rating", values: items.map(({ rating }) => rating ? new Intl.NumberFormat("id-ID").format(rating) : "—") },
    { label: "Toko", values: items.map(({ storeName }) => storeName) },
    ...[...fields].map(([key, label]) => ({ label, values: items.map(({ specs }) => specs.find((item) => item.key === key)?.value ?? "—") })),
  ];

  return <div className="space-y-4 pt-4 lg:pt-0">
    {query.p !== undefined && <SyncComparison slugs={keys} />}
    {query.p === undefined && <ResumeComparison />}
    <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: "Bandingkan Produk" }]} />
    <h1 className="font-heading text-headline font-extrabold">Bandingkan Produk ({items.length} Produk)</h1>
    <p className="text-sm text-muted-foreground">Pilih hingga empat produk. Latar biru menandai spesifikasi yang berbeda.</p>
    {items.length < 4 && <form action="/bandingkan" className="flex flex-wrap items-end gap-2 rounded-card border border-border bg-card p-4">
      {keys.map((slug) => <input key={slug} type="hidden" name="p" value={slug} />)}
      {!keys.length && query.p !== undefined && <input type="hidden" name="p" value="" />}
      <label className="grid min-w-0 flex-1 gap-1 text-sm">Tambah Produk<Input name="q" maxLength={100} defaultValue={search} placeholder="Cari nama produk" /></label>
      <Button type="submit" variant="secondary">Cari</Button>
    </form>}
    {search && items.length < 4 && <div className="space-y-2 rounded-card border border-border bg-card p-3">
      {suggestions.items.filter(({ slug }) => !keys.includes(slug)).length
        ? suggestions.items.filter(({ slug }) => !keys.includes(slug)).map((item) => (
          <Link key={item.id} href={compareHref([...keys, item.slug])} className={buttonClass("outline", "mr-2 text-left")}>{item.name}</Link>
        )) : <p className="text-sm">Tidak ada produk lain yang cocok.</p>}
    </div>}
    {items.length > 0 ? <div role="region" aria-label="Tabel perbandingan produk" tabIndex={0} className="overflow-x-auto rounded-card border border-border bg-card">
      <table className="w-full text-left text-sm">
        <thead><tr><th scope="col" className="min-w-28 p-3 align-top">Spesifikasi</th>{items.map((item) => (
          <th key={item.id} scope="col" className="min-w-40 space-y-2 border-l border-border p-3 align-top">
            {item.image && <Image src={item.image.url} alt={item.image.altText} width={112} height={112} className="size-28 object-contain" />}
            <Link href={"/produk/" + item.slug} className="block text-brand-dark hover:underline">{item.name}</Link>
            <Link href={compareHref(keys.filter((slug) => slug !== item.slug))} className={buttonClass("ghost", "px-0 text-xs")} aria-label={"Hapus " + item.name}>Hapus</Link>
          </th>
        ))}</tr></thead>
        <tbody>{attributes.map(({ label, values }, index) => <tr key={index} className="border-t border-border">
          <th scope="row" className="bg-muted p-3 font-medium">{label}</th>
          {values.map((value, column) => <td key={keys[column]} className={(new Set(values).size > 1 ? "bg-brand-tint " : "") + "border-l border-border p-3 wrap-anywhere"}>{value}</td>)}
        </tr>)}</tbody>
      </table>
    </div> : <EmptyState title="Belum ada produk untuk dibandingkan"><Link href="/cari" className={buttonClass("outline")}>Jelajahi Produk</Link></EmptyState>}
  </div>;
}

export default function ComparePage(props: PageProps<"/bandingkan">) {
  return <div data-stitch-canvas="1280"><Suspense fallback={<ProductGridSkeleton />}><Comparison {...props} /></Suspense></div>;
}
