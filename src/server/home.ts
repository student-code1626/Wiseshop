import { asc, desc, eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { products, stores } from "@/db/schema";
import { getCategories, productRows, withProductImages } from "./products";
import { activeOffers } from "./membership";

export async function getHome() {
  const db = getDb();
  const [categoryList, featured, discounts, newest, verifiedStores, availableVouchers] = await Promise.all([
    getCategories(),
    productRows(undefined, [desc(products.soldCount), desc(products.rating)], 15).then(withProductImages),
    productRows(gt(products.compareAtPrice, products.price), [desc(sql`(${products.compareAtPrice} - ${products.price}) / ${products.compareAtPrice}`)], 18).then(withProductImages),
    productRows(undefined, [desc(products.createdAt)], 48).then(withProductImages),
    db.select({ id: stores.id, name: stores.name, slug: stores.slug, city: stores.city, logoUrl: stores.logoUrl })
      .from(stores).where(eq(stores.status, "approved")).orderBy(asc(stores.id)).limit(3),
    activeOffers().then((offers) => offers.filter((offer) => offer.memberTier === 0).slice(0, 6)),
  ]);
  return { categoryList, featured, discounts, newest, verifiedStores, availableVouchers };
}
