import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { reviewTotals } from "../src/db/product-ratings.ts";
import { demoProductReviews, products, productVariants, stores } from "../src/db/schema.ts";
import { demoStores } from "./demo-catalog.ts";
import { demoReviewContent, demoReviewers } from "./demo-review-content.ts";

type SeedTransaction = Parameters<Parameters<MySql2Database["transaction"]>[0]>[0];

export async function seedDemoReviews(tx: SeedTransaction) {
  const content = new Map(Object.entries(demoReviewContent));
  const reviewBodies = [...content.values()].flatMap(([first, second]) => [first, second]);
  if (new Set(reviewBodies).size !== reviewBodies.length) {
    throw new Error("Isi ulasan demo harus unik.");
  }

  const demoProducts = await tx.select({ id: products.id, slug: products.slug }).from(products)
    .innerJoin(stores, eq(products.storeId, stores.id))
    .innerJoin(productVariants, and(eq(productVariants.productId, products.id),
      eq(productVariants.sku, sql`concat('DEMO-', upper(${products.slug}), '-1')`)))
    .where(and(inArray(products.slug, [...content.keys()]), inArray(stores.ownerId, demoStores.map(({ owner }) => `demo-user-${owner}`))))
    .orderBy(asc(products.id)).for("update");

  if (!demoProducts.length) return 0;

  const entries = demoProducts.flatMap(({ id, slug }) => {
    const reviews = content.get(slug);
    if (!reviews) throw new Error(`Ulasan demo tidak tersedia untuk ${slug}.`);
    const [first, second, secondRating = 4] = reviews;
    // Derive names from the slug so adding or reordering products keeps existing authors stable.
    const nameIndex = [...slug].reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 1), 0);
    return [
      { productId: id, position: 1, reviewerName: demoReviewers[nameIndex % demoReviewers.length], rating: 5, body: first },
      { productId: id, position: 2, reviewerName: demoReviewers[(nameIndex + 5) % demoReviewers.length], rating: secondRating, body: second },
    ];
  });

  await tx.insert(demoProductReviews).values(entries).onDuplicateKeyUpdate({ set: {
    reviewerName: sql`values(${demoProductReviews.reviewerName})`,
    rating: sql`values(${demoProductReviews.rating})`,
    body: sql`values(${demoProductReviews.body})`,
  } });

  const scores = await reviewTotals(tx, demoProducts.map(({ id }) => id));
  for (const [id, score] of scores) {
    await tx.update(products).set({ rating: score.points / score.count }).where(eq(products.id, id));
  }

  return entries.length;
}
