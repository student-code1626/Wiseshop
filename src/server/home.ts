import { and, asc, desc, eq, gt, isNull, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { products, stores, vouchers } from "@/db/schema";
import { getCategories, productRows, withProductImages } from "./products";

export async function getHome() {
  const db = getDb();
  const now = new Date();
  const [categoryList, featured, discounts, newest, verifiedStores, availableVouchers] = await Promise.all([
    getCategories(),
    productRows(undefined, [desc(products.soldCount), desc(products.rating)]).then(withProductImages),
    productRows(gt(products.compareAtPrice, products.price), [desc(sql`(${products.compareAtPrice} - ${products.price}) / ${products.compareAtPrice}`)]).then(withProductImages),
    productRows(undefined, [desc(products.createdAt)]).then(withProductImages),
    db.select({ id: stores.id, name: stores.name, slug: stores.slug, city: stores.city, logoUrl: stores.logoUrl })
      .from(stores).where(eq(stores.status, "approved")).orderBy(asc(stores.id)).limit(3),
    db.select().from(vouchers)
      .where(and(eq(vouchers.isActive, true), isNull(vouchers.storeId), lte(vouchers.startsAt, now), gt(vouchers.endsAt, now)))
      .orderBy(asc(vouchers.endsAt)).limit(3),
  ]);
  return { categoryList, featured, discounts, newest, verifiedStores, availableVouchers };
}
