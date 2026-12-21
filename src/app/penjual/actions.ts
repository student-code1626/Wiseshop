"use server";

import { randomUUID } from "node:crypto";
import { and, eq, exists, sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { categories, notifications, orders, productImages, products, productSpecs, productVariants, shipments, shippingRates, stores } from "@/db/schema";
import { requireRole, requireUser } from "@/lib/access";
import { numericSpec } from "@/lib/catalog-input";
import { checkoutId } from "@/lib/checkout-input";
import { discardProductImage, saveProductImage } from "@/server/product-upload";
import { sellerStore } from "@/server/seller";
import { reservedStock } from "@/server/inventory";

const name = z.string().trim().min(2).max(160);
const description = z.string().trim().min(10).max(4000);
const price = z.coerce.number().int().min(1).max(100_000_000);

function slugFor(value: string) {
  return (value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || "wiseshop")
    + "-" + randomUUID().slice(0, 8);
}

export async function registerShop(formData: FormData) {
  const owner = await requireUser();
  if (owner.role === "admin") notFound();
  const input = z.object({ name, city: z.string().trim().min(1).max(100), description }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/penjual/daftar?status=invalid");
  const [route] = await getDb().select({ id: shippingRates.id }).from(shippingRates).where(eq(shippingRates.originCity, input.data.city)).limit(1);
  if (!route) redirect("/penjual/daftar?status=invalid");
  const db = getDb();
  const existing = await sellerStore(owner.id);
  if (existing?.status === "rejected") {
    await db.update(stores).set({ ...input.data, status: "pending" }).where(and(
      eq(stores.id, existing.id), eq(stores.ownerId, owner.id), eq(stores.status, "rejected"),
    ));
  } else if (!existing) {
    await db.insert(stores).values({ ...input.data, ownerId: owner.id, slug: slugFor(input.data.name) })
      .onDuplicateKeyUpdate({ set: { id: sql`${stores.id}` } });
  }
  redirect("/penjual/daftar");
}

const productInput = z.object({
  name, description, categoryId: checkoutId,
  status: z.enum(["active", "draft"]),
});
const variantInput = z.object({
  id: checkoutId.optional(),
  name,
  price,
  stock: z.coerce.number().int().min(0).max(100_000),
});

export async function saveSellerProduct(formData: FormData) {
  const owner = await requireRole("seller");
  const store = await sellerStore(owner.id);
  if (store?.status !== "approved") notFound();
  const id = checkoutId.safeParse(formData.get("id"));
  const edit = formData.has("id");
  if (edit && !id.success) notFound();
  const path = id.success ? `/penjual/produk/baru?id=${id.data}&status=invalid` : "/penjual/produk/baru?status=invalid";
  const input = productInput.safeParse(Object.fromEntries(formData));
  const variantNames = formData.getAll("variantName");
  const variantIds = formData.getAll("variantId");
  const stock = formData.getAll("variantStock");
  const prices = formData.getAll("variantPrice");
  const variants = z.array(variantInput).min(1).max(8).safeParse(variantNames.flatMap((variantName, index) => {
    if (typeof variantName !== "string" || !variantName.trim()) return [];
    return [{ name: variantName, id: variantIds[index] || undefined, stock: stock[index], price: prices[index] }];
  }));
  if (!input.success || !variants.success || variantNames.length > 8) redirect(path);
  const lowestPrice = Math.min(...variants.data.map((variant) => variant.price));
  const [category] = await getDb().select().from(categories).where(eq(categories.id, input.data.categoryId));
  if (!category) redirect(path);
  const specs: (typeof productSpecs.$inferInsert)[] = [];
  for (const field of category.specFields ?? []) {
    const raw = formData.get(`spec-${field.key}`);
    if (typeof raw !== "string" || !raw.trim()) continue;
    const value = raw.trim();
    const numeric = field.type === "number" ? numericSpec.safeParse(value) : undefined;
    if (value.length > 255 || (numeric && !numeric.success)) redirect(path);
    specs.push({ productId: 0, specKey: field.key, specValue: numeric ? String(numeric.data) : value, specNum: numeric?.data ?? null });
  }
  const file = formData.get("photo");
  let uploaded: string | undefined;
  if (file instanceof File && file.size) {
    try { uploaded = await saveProductImage(file); }
    catch { redirect(path); }
  }
  try {
    await getDb().transaction(async (tx) => {
      const [currentStore] = await tx.select().from(stores).where(eq(stores.id, store.id)).for("update");
      if (currentStore?.status !== "approved" || currentStore.ownerId !== owner.id) throw new Error("Store unavailable.");
      let productId: number;
      if (edit && id.success) {
        const [current] = await tx.select().from(products).where(and(eq(products.id, id.data), eq(products.storeId, store.id))).for("update");
        if (!current) notFound();
        productId = current.id;
        await tx.update(products).set({
          ...input.data, price: lowestPrice,
          compareAtPrice: current.compareAtPrice && current.compareAtPrice > lowestPrice ? current.compareAtPrice : null,
          status: current.status === "hidden" ? "hidden" : input.data.status,
        }).where(eq(products.id, productId));
      } else {
        if (!uploaded) throw new Error("Initial product image is required.");
        const [created] = await tx.insert(products).values({
          ...input.data, price: lowestPrice, storeId: store.id, slug: slugFor(input.data.name),
        }).$returningId();
        productId = created.id;
      }
      const previous = await tx.select().from(productVariants).where(eq(productVariants.productId, productId)).orderBy(productVariants.id).for("update");
      const reserved = await reservedStock(tx, previous.map((variant) => variant.id));
      const seen = new Set<number>();
      for (const variant of variants.data) {
        const existing = previous.find(({ id }) => id === variant.id);
        const values = { name: variant.name, price: variant.price, stock: variant.stock, isActive: true };
        if (variant.id !== undefined) {
          if (!existing || seen.has(variant.id) || variant.stock < (reserved.get(variant.id) ?? 0)) throw new Error("Invalid variant.");
          seen.add(variant.id);
          await tx.update(productVariants).set(values).where(eq(productVariants.id, variant.id));
        } else {
          await tx.insert(productVariants).values({ ...values, productId, sku: randomUUID() });
        }
      }
      for (const variant of previous.filter(({ id, isActive }) => isActive && !seen.has(id))) {
        if (reserved.get(variant.id)) throw new Error("Variant has reserved stock.");
        await tx.update(productVariants).set({ isActive: false }).where(eq(productVariants.id, variant.id));
      }
      await tx.delete(productSpecs).where(eq(productSpecs.productId, productId));
      if (specs.length) await tx.insert(productSpecs).values(specs.map((spec) => ({ ...spec, productId })));
      if (uploaded) {
        await tx.delete(productImages).where(eq(productImages.productId, productId));
        await tx.insert(productImages).values({ productId, url: "/products/unggahan/" + uploaded, altText: input.data.name });
      }
    }, { isolationLevel: "read committed" });
  } catch {
    if (uploaded) await discardProductImage(uploaded);
    redirect(path);
  }
  redirect("/penjual/produk?status=saved");
}

export async function archiveSellerProduct(formData: FormData) {
  const owner = await requireRole("seller");
  const store = await sellerStore(owner.id);
  const id = checkoutId.safeParse(formData.get("id"));
  if (!id.success || store?.status !== "approved") notFound();
  const db = getDb();
  const [result] = await db.update(products).set({ status: "draft" }).where(and(
    eq(products.id, id.data), eq(products.storeId, store.id), eq(products.status, "active"),
    exists(db.select({ id: stores.id }).from(stores).where(and(
      eq(stores.id, store.id), eq(stores.ownerId, owner.id), eq(stores.status, "approved"),
    ))),
  ));
  redirect(`/penjual/produk?status=${result.affectedRows ? "archived" : "unavailable"}`);
}

export async function processSellerOrder(formData: FormData) {
  const owner = await requireRole("seller");
  const store = await sellerStore(owner.id);
  const data = z.object({
    id: checkoutId, intent: z.enum(["accept", "ship", "deliver"]),
    tracking: z.string().trim().max(100).optional(),
  }).safeParse(Object.fromEntries(formData));
  if (store?.status !== "approved" || !data.success) notFound();
  const { id, intent, tracking } = data.data;
  if (intent === "ship" && (!tracking || tracking.length < 3)) redirect("/penjual/pesanan?status=resi");
  const updated = await getDb().transaction(async (tx) => {
    const [currentStore] = await tx.select().from(stores).where(eq(stores.id, store.id)).for("update");
    if (currentStore?.status !== "approved" || currentStore.ownerId !== owner.id) return false;
    const transitions = { accept: ["paid", "processing"], ship: ["processing", "shipped"], deliver: ["shipped", "delivered"] } as const;
    const [before, after] = transitions[intent];
    const [order] = await tx.select().from(orders).where(and(eq(orders.id, id), eq(orders.storeId, store.id), eq(orders.status, before))).for("update");
    if (!order) return false;
    if (intent !== "accept") {
      const [shipment] = await tx.select().from(shipments).where(eq(shipments.orderId, id)).for("update");
      if (!shipment) return false;
      await tx.update(shipments).set(intent === "ship" ? { status: "shipped", trackingNumber: tracking, shippedAt: new Date() }
        : { status: "delivered", deliveredAt: new Date() }).where(eq(shipments.orderId, id));
    }
    await tx.update(orders).set({ status: after }).where(eq(orders.id, id));
    await tx.insert(notifications).values({
      userId: order.userId, title: `Pesanan #${id} diperbarui`,
      body: { accept: "Toko mulai memproses pesanan.", ship: "Toko mengirim pesanan.", deliver: "Kiriman tercatat sudah tiba." }[intent],
      href: `/pesanan/${id}`,
    });
    return true;
  });
  redirect(`/penjual/pesanan?status=${updated ? "updated" : "unavailable"}#pesanan-${id}`);
}
