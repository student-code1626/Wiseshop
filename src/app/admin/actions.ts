"use server";

import { and, eq, isNull, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { categories, products, session, stores, user, vouchers } from "@/db/schema";
import { requireRole } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";

export async function changeStoreStatus(formData: FormData) {
  await requireRole("admin");
  const input = z.object({ id: checkoutId, status: z.enum(["approved", "rejected", "suspended"]) }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/admin/toko?status=invalid");
  const { id, status } = input.data;
  await getDb().transaction(async (tx) => {
    const [store] = await tx.select().from(stores).where(eq(stores.id, id)).for("update");
    if (!store || store.status === status) return;
    await tx.update(stores).set({ status }).where(eq(stores.id, id));
    if (status === "approved") {
      await tx.update(user).set({ role: "seller" }).where(and(eq(user.id, store.ownerId), eq(user.role, "buyer")));
    }
  });
  redirect("/admin/toko");
}

export async function moderateProduct(formData: FormData) {
  await requireRole("admin");
  const input = z.object({ id: checkoutId, status: z.enum(["hidden", "draft"]) }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/admin/produk");
  const { id, status } = input.data;
  await getDb().update(products).set({ status }).where(and(eq(products.id, id),
    status === "draft" ? eq(products.status, "hidden") : ne(products.status, "hidden")));
  redirect("/admin/produk");
}

export async function manageUser(formData: FormData) {
  const actor = await requireRole("admin");
  const input = z.object({
    id: z.string().min(1).max(36), intent: z.enum(["role", "suspend", "restore"]),
    role: z.enum(["buyer", "seller", "admin"]).optional(),
  }).safeParse(Object.fromEntries(formData));
  if (!input.success || input.data.id === actor.id) redirect("/admin/pengguna?status=invalid");
  const { id, intent, role } = input.data;
  await getDb().transaction(async (tx) => {
    const [target] = await tx.select({ role: user.role }).from(user).where(eq(user.id, id)).for("update");
    if (!target || target.role === "admin") return;
    if (intent === "role" && role) {
      if (role === "seller") {
        const [approved] = await tx.select({ id: stores.id }).from(stores).where(and(eq(stores.ownerId, id), eq(stores.status, "approved")));
        if (!approved) return;
      }
      await tx.update(user).set({ role }).where(eq(user.id, id));
    }
    if (intent === "suspend" || intent === "restore") {
      await tx.update(user).set({ suspendedAt: intent === "suspend" ? new Date() : null }).where(eq(user.id, id));
      if (intent === "suspend") await tx.delete(session).where(eq(session.userId, id));
    }
  });
  redirect("/admin/pengguna");
}

const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160);
const specInput = z.array(z.object({
  key: z.string().regex(/^[a-z0-9_]{1,80}$/), label: z.string().trim().min(1).max(120),
  type: z.enum(["text", "number"]), unit: z.string().trim().max(20).optional(),
})).max(20);

export async function saveCategory(formData: FormData) {
  await requireRole("admin");
  const input = z.object({ name: z.string().trim().min(2).max(120), slug }).safeParse(Object.fromEntries(formData));
  const id = checkoutId.safeParse(formData.get("id"));
  const parent = checkoutId.safeParse(formData.get("parentId"));
  const raw = z.string().max(6000).safeParse(formData.get("specFields") ?? "");
  if (!input.success || !raw.success || (formData.has("id") && !id.success)) redirect("/admin/kategori?status=invalid");
  const presets = raw.data.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [key, label, type, unit] = line.split("|").map((part) => part.trim());
    return { key, label, type, unit: unit || undefined };
  });
  const specs = specInput.safeParse(presets);
  if (!specs.success || new Set(specs.data.map(({ key }) => key)).size !== specs.data.length) redirect("/admin/kategori?status=invalid");
  const values = { ...input.data, specFields: specs.data };
  try {
    if (id.success) await getDb().update(categories).set(values).where(eq(categories.id, id.data));
    else await getDb().insert(categories).values({ ...values, parentId: parent.success ? parent.data : null });
  } catch {
    redirect("/admin/kategori?status=invalid");
  }
  redirect("/admin/kategori");
}

const money = z.coerce.number().int().min(0).max(4_294_967_295);
const optionalMoney = z.preprocess((value) => value === "" || value === null ? undefined : value, money.optional());
const voucherInput = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,80}$/),
  benefit: z.enum(["discount", "shipping", "cashback"]).default("discount"),
  memberTier: z.coerce.number().int().min(0).max(2).default(0),
  discountType: z.enum(["fixed", "percent"]),
  discountValue: money.refine((value) => value > 0),
  minimumSubtotal: money,
  maximumDiscount: optionalMoney,
  usageLimit: optionalMoney,
  startsAt: z.iso.date(),
  endsAt: z.iso.date(),
}).refine((value) => value.startsAt < value.endsAt && (value.discountType !== "percent" || value.discountValue <= 100));

export async function saveVoucher(formData: FormData) {
  await requireRole("admin");
  const input = voucherInput.safeParse(Object.fromEntries(formData));
  const id = checkoutId.safeParse(formData.get("id"));
  if (!input.success || (formData.has("id") && !id.success)) redirect("/admin/voucher?status=invalid");
  const values = {
    ...input.data, startsAt: new Date(input.data.startsAt + "T00:00:00+07:00"), endsAt: new Date(input.data.endsAt + "T00:00:00+07:00"),
    maximumDiscount: input.data.maximumDiscount ?? null, usageLimit: input.data.usageLimit ?? null,
    isActive: formData.has("isActive"),
  };
  try {
    if (id.success) await getDb().update(vouchers).set(values).where(and(eq(vouchers.id, id.data), isNull(vouchers.storeId)));
    else await getDb().insert(vouchers).values(values);
  } catch {
    redirect("/admin/voucher?status=invalid");
  }
  redirect("/admin/voucher");
}
