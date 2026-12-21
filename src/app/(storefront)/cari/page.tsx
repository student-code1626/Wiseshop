import { Suspense } from "react";
import { CatalogList } from "@/components/storefront/catalog-list";
import { ProductGridSkeleton } from "@/components/storefront/product-grid";

async function SearchResults({ searchParams }: PageProps<"/cari">) {
  return <CatalogList query={await searchParams} />;
}

export default function SearchPage(props: PageProps<"/cari">) {
  return <Suspense fallback={<ProductGridSkeleton />}><SearchResults {...props} /></Suspense>;
}
