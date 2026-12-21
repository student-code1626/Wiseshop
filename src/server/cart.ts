import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { cartItems, carts, productImages, products, productVariants, stores } from "@/db/schema";
import { availableStock, availableStockColumn, reservedStock } from "./inventory";

type Transaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

export async function lockCart(tx: Transaction, userId: string) {
  await tx.insert(carts).values({ userId }).onDuplicateKeyUpdate({ set: { userId } });
  const [cart] = await tx.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId)).for("update");
  return cart.id;
}

const productFields = {
    variantId: productVariants.id,
    variant: productVariants.name,
    stock: availableStockColumn,
    price: productVariants.price,
    name: products.name,
    slug: products.slug,
    image: sql<string | null>`(select ${productImages.url} from ${productImages}
      where ${productImages.productId} = ${products.id} order by ${productImages.position}, ${productImages.id} limit 1)`,
    storeId: stores.id,
    store: stores.name,
    city: stores.city,
    variantActive: productVariants.isActive,
    productStatus: products.status,
    storeStatus: stores.status,
};

export function readCart(userId: string, db: ReturnType<typeof getDb> | Transaction = getDb(), variantIds?: number[]) {
  return db.select({ ...productFields, quantity: cartItems.quantity }).from(carts)
    .innerJoin(cartItems, eq(cartItems.cartId, carts.id))
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(stores, eq(stores.id, products.storeId))
    .where(and(eq(carts.userId, userId), variantIds ? inArray(cartItems.variantId, variantIds) : undefined))
    .orderBy(asc(stores.name), asc(products.name), asc(productVariants.id));
}

export type CartLine = Awaited<ReturnType<typeof readCart>>[number];

export async function readDirectItem(variantId: number, quantity: number, db: ReturnType<typeof getDb> | Transaction = getDb()) {
  const [line] = await db.select(productFields).from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(stores, eq(stores.id, products.storeId))
    .where(eq(productVariants.id, variantId));
  return line ? [{ ...line, quantity }] : [];
}

export function isAvailable(line: Pick<CartLine, "variantActive" | "productStatus" | "storeStatus">) {
  return line.variantActive && line.productStatus === "active" && line.storeStatus === "approved";
}

export function groupCart(lines: CartLine[]) {
  const groups = new Map<number, CartLine[]>();
  for (const line of lines) {
    const group = groups.get(line.storeId);
    if (group) group.push(line);
    else groups.set(line.storeId, [line]);
  }
  return [...groups.values()];
}

export function changeCart(userId: string, variantId: number, quantity: number, mode: "add" | "set" | "remove", slug?: string) {
  return getDb().transaction(async (tx) => {
    const cartId = await lockCart(tx, userId);
    const key = and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId));
    if (mode === "remove") {
      await tx.delete(cartItems).where(key);
      return true;
    }
    const [variant] = await tx.select({
      stock: productVariants.stock,
      variantActive: productVariants.isActive,
      productStatus: products.status,
      storeStatus: stores.status,
    }).from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .innerJoin(stores, eq(stores.id, products.storeId))
      .where(and(eq(productVariants.id, variantId), slug ? eq(products.slug, slug) : undefined)).for("update");
    const [previous] = await tx.select({ quantity: cartItems.quantity }).from(cartItems).where(key);
    const next = mode === "add" ? quantity + (previous?.quantity ?? 0) : quantity;
    if (!variant || !isAvailable(variant) || next > 99) return false;
    const reserved = await reservedStock(tx, [variantId]);
    if (next > availableStock(variant.stock, reserved.get(variantId))) return false;
    if (mode === "set" && !previous) return false;
    await tx.insert(cartItems).values({ cartId, variantId, quantity: next })
      .onDuplicateKeyUpdate({ set: { quantity: next } });
    return true;
  });
}
