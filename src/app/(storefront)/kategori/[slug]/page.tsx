import { Suspense } from "react";
import { CatalogList } from "@/components/storefront/catalog-list";
import { ProductGridSkeleton } from "@/components/storefront/product-grid";

async function CategoryResults({ params, searchParams }: PageProps<"/kategori/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <CatalogList categorySlug={slug} query={query} />;
}

export default function CategoryPage(props: PageProps<"/kategori/[slug]">) {
  return <Suspense fallback={<ProductGridSkeleton />}><CategoryResults {...props} /></Suspense>;
}
