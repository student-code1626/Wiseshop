import { Archive, ImageIcon, PackagePlus, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { SellerFilters, SellerNotice, SellerPageHeader, SellerUnavailable } from "@/components/dashboard/seller-ui";
import { Badge, Button, Input, Select, buttonClass } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/feedback";
import { requireRole } from "@/lib/access";
import { searchTerm } from "@/lib/catalog-input";
import { formatRupiah } from "@/lib/utils";
import { sellerProducts, sellerStore } from "@/server/seller";
import { archiveSellerProduct } from "../actions";

type Product = Awaited<ReturnType<typeof sellerProducts>>[number];
const statusLabels = { active: "Aktif", draft: "Draf", hidden: "Disembunyikan" };
const statusTones = { active: "success", draft: "neutral", hidden: "promo" } as const;
const filters = [
  { key: "", label: "Semua", includes: () => true },
  { key: "active", label: "Aktif", includes: (product: Product) => product.status === "active" },
  { key: "draft", label: "Draf", includes: (product: Product) => product.status === "draft" },
  { key: "hidden", label: "Disembunyikan", includes: (product: Product) => product.status === "hidden" },
  { key: "stok-habis", label: "Stok habis", includes: (product: Product) => product.status === "active" && product.stock === 0 },
];
const number = new Intl.NumberFormat("id-ID");

export default function SellerProductsPage(props: PageProps<"/penjual/produk">) {
  return <Suspense fallback={<DashboardLoading />}><SellerProducts {...props} /></Suspense>;
}

async function SellerProducts({ searchParams }: PageProps<"/penjual/produk">) {
  const [owner, query] = await Promise.all([requireRole("seller"), searchParams]);
  const store = await sellerStore(owner.id);
  const approved = store?.status === "approved";
  const products = store ? await sellerProducts(store.id) : [];
  const filter = filters.find(({ key }) => key === query.filter) ?? filters[0];
  const term = searchTerm.safeParse(query.q).data ?? "";
  const category = typeof query.kategori === "string" ? query.kategori : "";
  const categories = [...new Set(products.map(({ category }) => category))].sort((a, b) => a.localeCompare(b, "id"));
  const candidates = products.filter((product) => (!category || product.category === category) &&
    (!term || [product.name, String(product.id)].some((value) => value.toLowerCase().includes(term.toLowerCase()))));
  const entries = candidates.filter(filter.includes);
  if (query.urut === "stok") entries.sort((a, b) => a.stock - b.stock);

  function hrefFor(key: string) {
    const params = new URLSearchParams();
    if (key) params.set("filter", key);
    if (term) params.set("q", term);
    if (category) params.set("kategori", category);
    if (query.urut === "stok") params.set("urut", "stok");
    return params.size ? `/penjual/produk?${params}` : "/penjual/produk";
  }

  return <div className="grid min-w-0 gap-5">
    <SellerPageHeader title="Produk Saya" description={`${number.format(products.length)} produk dalam katalog toko`}
      action={approved && <Link className={buttonClass("secondary")} href="/penjual/produk/baru">
        <PackagePlus aria-hidden="true" className="size-[18px]" /> Tambah Produk
      </Link>} />
    {!approved && <SellerUnavailable status={store?.status} />}
    {query.status === "saved" && <SellerNotice tone="success">Produk berhasil disimpan.</SellerNotice>}
    {query.status === "archived" && <SellerNotice tone="success">Produk dipindahkan ke draf.</SellerNotice>}
    {query.status === "unavailable" && <SellerNotice tone="error">Produk tidak dapat diarsipkan. Periksa status produk dan toko.</SellerNotice>}
    <section aria-label="Daftar produk" className="min-w-0 overflow-hidden rounded-card border border-border bg-card">
      <SellerFilters items={filters.map((entry) => ({
        href: hrefFor(entry.key), label: entry.label, selected: entry.key === filter.key, total: candidates.filter(entry.includes).length,
      }))} />
      <form action="/penjual/produk" className="grid gap-2 border-b border-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,10rem)_minmax(0,9rem)_auto] sm:p-4">
        {filter.key && <input type="hidden" name="filter" value={filter.key} />}
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
          <Input name="q" type="search" defaultValue={term} placeholder="Cari nama atau ID produk" aria-label="Cari nama atau ID produk" className="pl-9" />
        </div>
        <Select aria-label="Kategori produk" name="kategori" defaultValue={category}>
          <option value="">Semua kategori</option>{categories.map((name) => <option key={name}>{name}</option>)}
        </Select>
        <Select aria-label="Urutan produk" name="urut" defaultValue={query.urut === "stok" ? "stok" : ""}>
          <option value="">Baru diubah</option><option value="stok">Stok terendah</option>
        </Select>
        <Button type="submit" variant="outline">Terapkan</Button>
      </form>
      {entries.length ? <>
        <div aria-hidden="true" className="hidden grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)_minmax(0,.85fr)_minmax(0,1fr)_auto] gap-3 bg-muted px-5 py-3 text-xs font-semibold text-muted-foreground xl:grid">
          <span>Produk</span><span>Harga mulai</span><span>Stok tersedia</span><span>Status</span><span className="min-w-32 text-right">Aksi</span>
        </div>
        <ul className="divide-y divide-border">
          {entries.map((product) => <li key={product.id} className="grid min-w-0 gap-3 p-4 xl:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)_minmax(0,.85fr)_minmax(0,1fr)_auto] xl:items-center xl:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-card">
                {product.image ? <Image src={product.image} alt="" fill sizes="48px" className="object-contain p-1" />
                  : <ImageIcon aria-hidden="true" className="size-5 text-muted-foreground" />}
              </span>
              <div className="min-w-0"><p className="font-semibold wrap-anywhere">{product.name}</p>
                <p className="text-xs text-muted-foreground wrap-anywhere">{product.category} · #{product.id}</p></div>
            </div>
            <p className="text-sm font-semibold tabular-nums"><span className="mr-2 font-normal text-muted-foreground xl:sr-only">Harga mulai</span>{formatRupiah(product.price)}</p>
            <p className="text-sm tabular-nums"><span className="mr-2 text-muted-foreground xl:sr-only">Stok tersedia</span>{number.format(product.stock)}</p>
            <div><Badge tone={statusTones[product.status]} className="rounded-full py-1.5">{statusLabels[product.status]}</Badge></div>
            <div className="flex min-w-32 flex-wrap items-center gap-1 xl:justify-end">
              {approved && <><Link className={buttonClass("outline", "px-3")} aria-label={`Ubah ${product.name}`}
                href={`/penjual/produk/baru?id=${product.id}`}>Ubah</Link>
                {product.status === "active" && <form action={archiveSellerProduct}>
                  <input type="hidden" name="id" value={product.id} />
                  <Button type="submit" variant="ghost" className="px-2.5" aria-label={`Arsipkan ${product.name}`} title="Arsipkan">
                    <Archive aria-hidden="true" className="size-[18px]" /><span className="xl:sr-only">Arsipkan</span>
                  </Button>
                </form>}</>}
            </div>
          </li>)}
        </ul>
      </> : <div className="p-4"><EmptyState title={products.length ? "Produk tidak ditemukan" : "Belum ada produk"}>
        {products.length > 0 ? <Link href="/penjual/produk" className={buttonClass("ghost")}>Reset filter</Link>
          : approved && <Link href="/penjual/produk/baru" className={buttonClass("ghost")}>Tambahkan produk pertama</Link>}
      </EmptyState></div>}
    </section>
  </div>;
}
