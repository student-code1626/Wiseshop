import { and, asc, desc, eq, gt, inArray, isNull, lte, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, productImages, products, stores, vouchers } from "@/db/schema";

const categoryColumns = { id: categories.id, name: categories.name, slug: categories.slug, parentId: categories.parentId };
const productColumns = {
  id: products.id, name: products.name, slug: products.slug, price: products.price,
  compareAtPrice: products.compareAtPrice, rating: products.rating, soldCount: products.soldCount,
  city: stores.city, storeName: stores.name,
};

function productRows(filters: SQL | undefined, order: SQL[], limit = 5, offset = 0) {
  return getDb().select(productColumns).from(products)
    .innerJoin(stores, eq(stores.id, products.storeId))
    .where(and(eq(products.status, "active"), eq(stores.status, "approved"), filters))
    .orderBy(...order, desc(products.id)).limit(limit).offset(offset);
}

export type ProductSummary = Awaited<ReturnType<typeof productRows>>[number] & {
  image: Pick<typeof productImages.$inferSelect, "url" | "altText"> | undefined;
};
export type HomeCategory = Awaited<ReturnType<typeof getCategories>>[number];

async function loadImages(rows: { id: number }[]) {
  const images = new Map<number, NonNullable<ProductSummary["image"]>>();
  if (rows.length === 0) return images;

  const ids = [...new Set(rows.map(({ id }) => id))];
  const result = await getDb().select({ productId: productImages.productId, url: productImages.url, altText: productImages.altText })
    .from(productImages).where(inArray(productImages.productId, ids))
    .orderBy(asc(productImages.position), asc(productImages.id));

  for (const { productId, url, altText } of result) {
    if (!images.has(productId) && url.startsWith("/products/") && !url.includes("..")) {
      images.set(productId, { url, altText });
    }
  }
  return images;
}

function getCategories() {
  return getDb().select(categoryColumns).from(categories).orderBy(asc(categories.id));
}

export async function getHome() {
  const db = getDb();
  const now = new Date();
  const [categoryList, featured, discounts, newest, verifiedStores, availableVouchers] = await Promise.all([
    getCategories(),
    productRows(undefined, [desc(products.soldCount), desc(products.rating)]),
    productRows(gt(products.compareAtPrice, products.price), [desc(sql`(${products.compareAtPrice} - ${products.price}) / ${products.compareAtPrice}`)]),
    productRows(undefined, [desc(products.createdAt)]),
    db.select({ id: stores.id, name: stores.name, city: stores.city, logoUrl: stores.logoUrl })
      .from(stores).where(eq(stores.status, "approved")).orderBy(asc(stores.id)).limit(3),
    db.select().from(vouchers)
      .where(and(eq(vouchers.isActive, true), isNull(vouchers.storeId), lte(vouchers.startsAt, now), gt(vouchers.endsAt, now)))
      .orderBy(asc(vouchers.endsAt)).limit(3),
  ]);

  const images = await loadImages([...featured, ...discounts, ...newest]);
  const enrich = (rows: typeof featured): ProductSummary[] => rows.map((row) => ({ ...row, image: images.get(row.id) }));
  return { categoryList, featured: enrich(featured), discounts: enrich(discounts), newest: enrich(newest), verifiedStores, availableVouchers };
}

const pageSize = 12;

export async function searchHome(query: string, category: string, page: number) {
  const categoryList = await getCategories();
  const selected = categoryList.find(({ slug }) => slug === category);
  const categoryIds = selected
    ? [selected.id, ...categoryList.filter(({ parentId }) => parentId === selected.id).map(({ id }) => id)]
    : [];
  const rows = category && !selected ? [] : await productRows(and(
    query ? sql`locate(${query}, ${products.name}) > 0` : undefined,
    categoryIds.length > 0 ? inArray(products.categoryId, categoryIds) : undefined,
  ), [desc(products.createdAt)], pageSize + 1, (page - 1) * pageSize);
  const hasNext = rows.length > pageSize;
  const items = rows.slice(0, pageSize);
  const images = await loadImages(items);
  return { categoryList, selected, hasNext, items: items.map((row) => ({ ...row, image: images.get(row.id) })) };
}
