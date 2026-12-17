import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { SellerProductForm } from "@/components/dashboard/seller-product-form";
import { requireRole } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { sellerCategories, sellerProduct, sellerStore } from "@/server/seller";

type Props = { searchParams: Promise<{ id?: string; status?: string }> };

export default function EditSellerProductPage(props: Props) {
  return <Suspense fallback={<DashboardLoading />}><EditProduct {...props} /></Suspense>;
}

async function EditProduct({ searchParams }: Props) {
  const [owner, query] = await Promise.all([requireRole("seller"), searchParams]);
  const store = await sellerStore(owner.id);
  if (store?.status !== "approved") notFound();
  const id = checkoutId.safeParse(query.id);
  if (query.id !== undefined && !id.success) notFound();
  const [categories, product] = await Promise.all([sellerCategories(), id.success ? sellerProduct(store.id, id.data) : undefined]);
  if (id.success && !product) notFound();
  return <section className="mx-auto grid max-w-5xl gap-4">
    <Link href="/penjual/produk" className="font-bold text-brand-dark">Produk Saya</Link>
    <h1 className="font-heading text-headline font-extrabold">{product ? "Ubah Produk" : "Tambah Produk Baru"}</h1>
    {query.status === "invalid" && <p role="alert" className="text-promo">Periksa data produk, foto, dan stok varian yang dipesan.</p>}
    <SellerProductForm categories={categories} product={product} />
  </section>;
}
