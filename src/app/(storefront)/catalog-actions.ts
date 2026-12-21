"use server";

import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { products, stores, wishlists } from "@/db/schema";
import { getUser } from "@/lib/access";
import { searchTerm, slugInput } from "@/lib/catalog-input";
import { categoryTreeIds, getCategories, searchProducts } from "@/server/products";

export async function suggestProducts(term: string, category: string) {
  const query = searchTerm.safeParse(term);
  if (!query.success || query.data.length < 2) return [];
  const selected = slugInput.safeParse(category).data;
  let categoryIds: number[] | undefined;
  if (selected) {
    const all = await getCategories();
    const row = all.find(({ slug }) => slug === selected);
    categoryIds = row ? categoryTreeIds(row, all) : [];
  }
  const { items } = await searchProducts({ query: query.data, sort: "terlaris", categoryIds }, 8);
  return items.map(({ name, slug }) => ({ name, slug }));
}

export type WishlistState = { error?: string; saved?: boolean };

export async function setWishlist(_: WishlistState, form: FormData): Promise<WishlistState> {
  const input = z.object({ slug: slugInput, intent: z.enum(["save", "remove"]) })
    .safeParse({ slug: form.get("slug"), intent: form.get("intent") });
  if (!input.success) return { error: "Pilihan wishlist tidak valid." };
  const account = await getUser(await headers());
  if (!account || account.role === "admin") return { error: "Masuk sebagai pembeli atau penjual untuk memakai wishlist." };

  const { slug, intent } = input.data;
  const db = getDb();
  try {
    const [product] = await db.select({ id: products.id }).from(products)
      .innerJoin(stores, eq(stores.id, products.storeId))
      .where(and(eq(products.slug, slug), intent === "save" ? and(eq(products.status, "active"), eq(stores.status, "approved")) : undefined))
      .limit(1);
    if (!product) return { error: "Produk sudah tidak tersedia." };

    if (intent === "save") {
      await db.insert(wishlists).values({ userId: account.id, productId: product.id })
        .onDuplicateKeyUpdate({ set: { productId: sql`${wishlists.productId}` } });
    } else {
      await db.delete(wishlists).where(and(eq(wishlists.userId, account.id), eq(wishlists.productId, product.id)));
    }
  } catch {
    return { error: "Wishlist belum dapat diperbarui. Coba lagi." };
  }
  revalidatePath("/wishlist");
  revalidatePath("/produk/" + slug);
  return { saved: intent === "save" };
}
