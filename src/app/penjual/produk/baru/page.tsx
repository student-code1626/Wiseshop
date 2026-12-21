import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DashboardLoading } from "@/components/dashboard/dashboard-panel";
import { SellerProductForm } from "@/components/dashboard/seller-product-form";
import { SellerNotice, SellerPageHeader, SellerUnavailable } from "@/components/dashboard/seller-ui";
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
  if (store?.status !== "approved") return <div className="space-y-5">
    <SellerPageHeader title="Produk Toko" back={{ href: "/penjual/produk", label: "Produk Saya" }} />
    <SellerUnavailable status={store?.status} />
  </div>;
  const id = checkoutId.safeParse(query.id);
  if (query.id !== undefined && !id.success) notFound();
  const [categories, product] = await Promise.all([sellerCategories(), id.success ? sellerProduct(store.id, id.data) : undefined]);
  if (id.success && !product) notFound();
  return <div className="mx-auto grid min-w-0 max-w-5xl gap-5">
    <SellerPageHeader title={product ? "Ubah Produk" : "Tambah Produk Baru"} back={{ href: "/penjual/produk", label: "Produk Saya" }}
      description={product?.name ?? "Isi informasi produk sebelum menayangkannya di toko."} />
    {query.status === "invalid" && <SellerNotice tone="error">Produk belum tersimpan. Periksa isian, ukuran foto, dan stok varian yang sedang dipesan.</SellerNotice>}
    <SellerProductForm categories={categories} product={product} />
  </div>;
}
