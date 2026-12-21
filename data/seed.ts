import { hashPassword } from "better-auth/crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import type { Connection } from "mysql2/promise";
import {
  account, addresses, categories, orderItems, orders, payments, productImages,
  productSpecs, productVariants, products, reviews, shipments, shippingRates, stores, user, vouchers, wishlists,
} from "../src/db/schema.ts";
import { demoCategories, demoPassword, demoStores, type loadDemoProducts } from "./demo-catalog.ts";
import { seedDemoReviews } from "./seed-demo-reviews.ts";

const buyerId = "demo-user-buyer";
const originalOutOfStock: Record<string, number> = {
  "samsung-galaxy-tab-s10-fe": 203,
  "filosofi-teras": 30,
  "casio-g-shock-ga-700-1b": 258,
};

const demoUsers = [
  { id: buyerId, name: "Rina Pratama", email: "buyer@wiseshop.test", role: "buyer" },
  { id: "demo-user-seller", name: "Dimas Saputra", email: "seller@wiseshop.test", role: "seller" },
  { id: "demo-user-admin", name: "Admin WiseShop", email: "admin@wiseshop.test", role: "admin" },
  { id: "demo-user-gawai", name: "Nadia Putri", email: "gawai@wiseshop.test", role: "seller" },
  { id: "demo-user-peranti", name: "Ardi Prasetyo", email: "peranti@wiseshop.test", role: "seller" },
  { id: "demo-user-bacaan", name: "Ayu Lestari", email: "bacaan@wiseshop.test", role: "seller" },
  { id: "demo-user-waktu", name: "Rizal Aji", email: "waktu@wiseshop.test", role: "seller" },
] as const;

const shippingAddress = {
  recipient: "Rina Pratama",
  phone: "+620000000000",
  province: "DKI Jakarta",
  city: "Jakarta Selatan",
  district: "Tebet",
  postalCode: "12810",
  streetAddress: "Jalan Contoh Demo 12",
};

const orderExamples = [
  {
    reference: "WS-DEMO-001", product: "lenovo-ideapad-slim-5-14-oled", status: "completed",
    date: "2026-12-08T09:20:00Z", body: "Layarnya nyaman untuk kerja dokumen. Unit dan pengisi daya sampai dalam kondisi baik.", rating: 5,
  },
  {
    reference: "WS-DEMO-002", product: "atomic-habits", status: "completed",
    date: "2026-12-10T10:30:00Z", body: "Edisi bahasa Indonesia sesuai pesanan. Sudut buku sampai dalam kondisi rapi.", rating: 5,
  },
  {
    reference: "WS-DEMO-003", product: "logitech-mx-master-3s", status: "shipped",
    date: "2026-12-16T08:45:00Z",
  },
  {
    reference: "WS-DEMO-004", product: "samsung-galaxy-a57-5g", status: "pending",
    date: "2026-12-17T02:00:00Z",
  },
] as const;

function requireId(value: number | undefined, name: string) {
  if (value === undefined) {
    throw new Error(`Relasi data demo tidak ditemukan: ${name}.`);
  }
  return value;
}

export async function seedDemo(connection: Connection, catalog: Awaited<ReturnType<typeof loadDemoProducts>>) {
  const database = drizzle(connection);
  await database.transaction(async (tx) => {
    await tx.insert(user).values(demoUsers.map((entry) => ({ ...entry, emailVerified: true })))
      .onDuplicateKeyUpdate({ set: { id: sql`${user.id}` } });

    const usersInDatabase = await tx.select({ id: user.id, email: user.email }).from(user)
      .where(inArray(user.id, demoUsers.map(({ id }) => id)));
    const emailsById = new Map(usersInDatabase.map(({ id, email }) => [id, email]));
    for (const entry of demoUsers) {
      if (emailsById.get(entry.id) !== entry.email) {
        throw new Error(`Kunci akun demo bertabrakan dengan akun yang ada: ${entry.email}.`);
      }
    }

    const credentialUsers = demoUsers.slice(0, 3);
    const credentials = await tx.select({ userId: account.userId }).from(account)
      .where(and(eq(account.providerId, "credential"), inArray(account.userId, credentialUsers.map(({ id }) => id))));
    const usersWithCredentials = new Set(credentials.map(({ userId }) => userId));
    const newCredentials = credentialUsers.filter(({ id }) => !usersWithCredentials.has(id));
    if (newCredentials.length > 0) {
      await tx.insert(account).values(await Promise.all(newCredentials.map(async ({ id }) => ({
        id: `${id}-credential`, userId: id, accountId: id, providerId: "credential",
        password: await hashPassword(demoPassword),
      }))));
    }

    const storeIds = new Map<string, number>();
    for (const { owner, name, slug, city, description } of demoStores) {
      const ownerId = `demo-user-${owner}`;
      await tx.insert(stores).values({
        ownerId, name, slug, city, description, status: "approved", logoUrl: `/products/${slug}-logo.webp`,
      }).onDuplicateKeyUpdate({ set: { id: sql`${stores.id}` } });

      const [store] = await tx.select({ id: stores.id, ownerId: stores.ownerId }).from(stores)
        .where(eq(stores.slug, slug));
      if (store?.ownerId !== ownerId) {
        throw new Error(`Kunci toko demo bertabrakan dengan toko yang ada: ${slug}.`);
      }
      storeIds.set(slug, store.id);
    }

    const categoryIds = new Map<string, number>();
    for (const { name, slug, parent, specFields } of demoCategories) {
      const parentId = parent ? requireId(categoryIds.get(parent), parent) : null;
      await tx.insert(categories).values({ name, slug, parentId, specFields })
        .onDuplicateKeyUpdate({ set: { id: sql`${categories.id}` } });
      const [category] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug));
      categoryIds.set(slug, requireId(category?.id, slug));
    }

    const productIndex = new Map<string, {
      id: number; name: string; storeId: number;
      variant: { id: number; name: string; price: number };
    }>();

    const legacy = await tx.select({ id: products.id, slug: products.slug, sku: productVariants.sku }).from(products)
      .innerJoin(productVariants, eq(productVariants.productId, products.id)).where(inArray(products.storeId, [...storeIds.values()]));
    const included = new Set(catalog.map(({ slug }) => slug));
    const obsolete = legacy.filter(({ slug, sku }) => !included.has(slug) && sku === `DEMO-${slug.toUpperCase()}-1`);
    if (obsolete.length) await tx.update(products).set({ status: "draft" }).where(inArray(products.id, obsolete.map(({ id }) => id)));

    for (const [index, entry] of catalog.entries()) {
      const storeId = requireId(storeIds.get(entry.store), entry.store);
      await tx.insert(products).values({
        storeId, categoryId: requireId(categoryIds.get(entry.category), entry.category),
        name: entry.name, slug: entry.slug, description: entry.description,
        price: entry.price, compareAtPrice: index % 4 === 0 ? entry.price + Math.ceil(entry.price * 0.08 / 1000) * 1000 : null,
        status: "active", soldCount: 12 + (index * 37) % 401,
      }).onDuplicateKeyUpdate({ set: { id: sql`${products.id}` } });
      const [product] = await tx.select({ id: products.id, storeId: products.storeId, name: products.name })
        .from(products).where(eq(products.slug, entry.slug));
      if (product?.storeId !== storeId) {
        throw new Error(`Kunci produk demo bertabrakan dengan produk yang ada: ${entry.slug}.`);
      }

      const variants = entry.colors?.map((color) => `${entry.variant} · ${color}`) ?? [entry.variant];
      const sku = `DEMO-${entry.slug.toUpperCase()}`;
      await tx.insert(productVariants).values(variants.map((name, variantIndex) => ({
        productId: product.id, sku: `${sku}-${variantIndex + 1}`, name, price: entry.price,
        stock: 4 + (index * 13 + variantIndex * 7) % 84,
      }))).onDuplicateKeyUpdate({ set: { id: sql`${productVariants.id}` } });
      const originalSoldCount = originalOutOfStock[entry.slug];
      if (originalSoldCount !== undefined) {
        await tx.update(productVariants).set({ stock: 4 }).where(and(
          eq(productVariants.productId, product.id), eq(productVariants.stock, 0),
          eq(productVariants.sku, sku + "-1"), eq(productVariants.isActive, true),
          sql`exists (select 1 from ${products} where ${products.id} = ${product.id} and ${products.soldCount} = ${originalSoldCount})`,
          sql`not exists (select 1 from ${orderItems} where ${orderItems.variantId} = ${productVariants.id})`,
        ));
      }

      const [variant] = await tx.select({
        id: productVariants.id, name: productVariants.name, price: productVariants.price,
      }).from(productVariants).where(and(eq(productVariants.productId, product.id), eq(productVariants.sku, `${sku}-1`)));
      if (!variant) {
        throw new Error(`Varian data demo tidak ditemukan: ${entry.slug}.`);
      }
      productIndex.set(entry.slug, { ...product, variant });

      await tx.insert(productSpecs).values(Object.entries(entry.specs).map(([key, value]) => ({
        productId: product.id, specKey: key, specValue: String(value), specNum: typeof value === "number" ? value : null,
      }))).onDuplicateKeyUpdate({ set: {
        specValue: sql`values(${productSpecs.specValue})`,
        specNum: sql`values(${productSpecs.specNum})`,
      } });

      const currentImages = await tx.select({ url: productImages.url, altText: productImages.altText }).from(productImages)
        .where(eq(productImages.productId, product.id)).orderBy(productImages.position, productImages.id);
      if (JSON.stringify(currentImages) !== JSON.stringify(entry.gallery)) {
        await tx.delete(productImages).where(eq(productImages.productId, product.id));
        await tx.insert(productImages).values(entry.gallery.map((image, position) => ({ ...image, position, productId: product.id })));
      }
    }

    const [address] = await tx.select({ id: addresses.id }).from(addresses).where(eq(addresses.userId, buyerId)).limit(1);
    if (!address) {
      await tx.insert(addresses).values({ ...shippingAddress, userId: buyerId, label: "Rumah", isDefault: true });
    }

    const cities = [...new Set([shippingAddress.city, "Bogor", ...demoStores.map(({ city }) => city)])];
    await tx.insert(shippingRates).values(cities.flatMap((originCity) => cities.flatMap((destinationCity) => {
      const regular = originCity === destinationCity ? 9_000 : 18_000;
      return [
        { originCity, destinationCity, courier: "Reguler (simulasi)", fee: regular },
        { originCity, destinationCity, courier: "Kilat (simulasi)", fee: regular + 8_000 },
      ];
    }))).onDuplicateKeyUpdate({ set: { id: sql`${shippingRates.id}` } });

    const laptopStore = requireId(storeIds.get("ruang-komputasi"), "ruang-komputasi");
    const voucherPeriod = { startsAt: new Date("2026-01-01T00:00:00Z"), endsAt: new Date("2031-01-01T00:00:00Z") };
    await tx.insert(vouchers).values([
      { ...voucherPeriod, code: "DEMOHEMAT", discountType: "percent", discountValue: 8, maximumDiscount: 40_000, minimumSubtotal: 250_000, usageLimit: 100 },
      { ...voucherPeriod, code: "DEMO-LAPTOP", storeId: laptopStore, discountType: "fixed", discountValue: 75_000, minimumSubtotal: 3_000_000, usageLimit: 30 },
      { ...voucherPeriod, code: "ONGKIR25", benefit: "shipping", discountType: "percent", discountValue: 100, maximumDiscount: 25_000, minimumSubtotal: 100_000, usageLimit: 150 },
      { ...voucherPeriod, code: "CASHBACK5", benefit: "cashback", discountType: "percent", discountValue: 5, maximumDiscount: 30_000, minimumSubtotal: 150_000, usageLimit: 150 },
      { ...voucherPeriod, code: "HEMAT20", discountType: "fixed", discountValue: 20_000, minimumSubtotal: 200_000, usageLimit: 150 },
      { ...voucherPeriod, code: "ONGKIRSILVER", benefit: "shipping", memberTier: 1, discountType: "percent", discountValue: 100, maximumDiscount: 40_000, minimumSubtotal: 150_000, usageLimit: 100 },
      { ...voucherPeriod, code: "SILVER10", memberTier: 1, discountType: "percent", discountValue: 10, maximumDiscount: 60_000, minimumSubtotal: 250_000, usageLimit: 100 },
      { ...voucherPeriod, code: "GOLDCASHBACK", benefit: "cashback", memberTier: 2, discountType: "percent", discountValue: 12, maximumDiscount: 100_000, minimumSubtotal: 300_000, usageLimit: 100 },
      { ...voucherPeriod, code: "ONGKIRGOLD", benefit: "shipping", memberTier: 2, discountType: "percent", discountValue: 100, maximumDiscount: 75_000, minimumSubtotal: 100_000, usageLimit: 100 },
    ]).onDuplicateKeyUpdate({ set: { id: sql`${vouchers.id}` } });
    const [laptopVoucher] = await tx.select({ id: vouchers.id }).from(vouchers).where(eq(vouchers.code, "DEMO-LAPTOP"));
    const laptopVoucherId = requireId(laptopVoucher?.id, "DEMO-LAPTOP");

    for (const example of orderExamples) {
      const [existing] = await tx.select({ id: payments.id }).from(payments)
        .where(eq(payments.reference, example.reference));
      if (existing) {
        continue;
      }

      const product = productIndex.get(example.product);
      if (!product) {
        throw new Error(`Produk pesanan demo tidak tersedia: ${example.product}.`);
      }

      const createdAt = new Date(example.date);
      const isPaid = example.status !== "pending";
      const shippingFee = product.storeId === laptopStore ? 24_000 : 14_000;
      const discount = product.storeId === laptopStore ? 75_000 : 0;
      const subtotal = product.variant.price;
      const total = subtotal + shippingFee - discount;
      const [payment] = await tx.insert(payments).values({
        userId: buyerId, reference: example.reference, status: isPaid ? "paid" : "pending",
        amount: total, paidAt: isPaid ? createdAt : null,
        expiresAt: isPaid ? null : new Date("2026-12-18T02:00:00Z"), createdAt,
      }).$returningId();

      const [order] = await tx.insert(orders).values({
        userId: buyerId, storeId: product.storeId, paymentId: payment.id, status: example.status,
        subtotal, discount, shippingFee, total, shippingAddress,
        voucherId: discount ? laptopVoucherId : null, createdAt,
      }).$returningId();

      const [item] = await tx.insert(orderItems).values({
        orderId: order.id, variantId: product.variant.id, productName: product.name,
        variantName: product.variant.name, unitPrice: subtotal, quantity: 1, createdAt,
      }).$returningId();

      if (isPaid) {
        const day = 24 * 60 * 60 * 1000;
        const isComplete = example.status === "completed";
        await tx.insert(shipments).values({
          orderId: order.id, courier: "Reguler Demo", trackingNumber: example.reference,
          status: isComplete ? "delivered" : "shipped", shippedAt: new Date(createdAt.getTime() + day),
          deliveredAt: isComplete ? new Date(createdAt.getTime() + 2 * day) : null,
        });
      }

      if ("rating" in example) {
        await tx.insert(reviews).values({
          orderItemId: item.id, rating: example.rating, body: example.body, createdAt: new Date("2026-12-15T09:00:00Z"),
        });
      }
    }

    await seedDemoReviews(tx);

    for (const slug of ["lenovo-ideapad-slim-5-14-oled", "laut-bercerita", "seiko-5-sports"]) {
      const productId = requireId(productIndex.get(slug)?.id, slug);
      await tx.insert(wishlists).values({ userId: buyerId, productId })
        .onDuplicateKeyUpdate({ set: { id: sql`${wishlists.id}` } });
    }
  });
}
