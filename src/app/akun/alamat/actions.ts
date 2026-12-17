"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { addresses, user } from "@/db/schema";
import { requireUser } from "@/lib/access";
import { addressInput, checkoutId } from "@/lib/checkout-input";
import { regionByCode } from "@/server/address-regions";

export async function saveAddress(formData: FormData) {
  const owner = await requireUser();
  const checkout = formData.get("lanjut") === "checkout";
  const id = checkoutId.safeParse(formData.get("id"));
  const input = addressInput.safeParse({ ...Object.fromEntries(formData), isDefault: formData.has("isDefault") });
  const invalid = "/akun/alamat?status=invalid" + (checkout ? "&lanjut=checkout" : "");
  if (!input.success || (formData.has("id") && !id.success)) redirect(invalid);
  const { region: code, ...fields } = input.data;
  const region = code ? await regionByCode(code) : undefined;
  if ((!region && code) || (!region && !id.success)) redirect(invalid);
  await getDb().transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, owner.id)).for("update");
    const entries = await tx.select({ id: addresses.id }).from(addresses).where(eq(addresses.userId, owner.id));
    if (id.success && !entries.some((entry) => entry.id === id.data)) return;
    const values = { ...fields, isDefault: fields.isDefault || !entries.length };
    const location = region && {
      province: region.province, city: region.city, district: region.district, village: region.village, postalCode: region.postalCode,
    };
    if (values.isDefault) {
      await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, owner.id));
    }
    if (id.success) {
      await tx.update(addresses).set({ ...values, ...location }).where(and(eq(addresses.id, id.data), eq(addresses.userId, owner.id)));
    } else if (location) {
      await tx.insert(addresses).values({ ...values, ...location, userId: owner.id });
    }
  });
  redirect(checkout ? "/checkout" : "/akun/alamat");
}

export async function removeAddress(formData: FormData) {
  const owner = await requireUser();
  const id = checkoutId.safeParse(formData.get("id"));
  if (!id.success) redirect("/akun/alamat?status=invalid");
  await getDb().transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, owner.id)).for("update");
    const ownerAddresses = eq(addresses.userId, owner.id);
    const [removed] = await tx.select().from(addresses).where(and(eq(addresses.id, id.data), ownerAddresses));
    if (!removed) return;
    await tx.delete(addresses).where(and(eq(addresses.id, id.data), ownerAddresses));
    if (removed.isDefault) {
      const [replacement] = await tx.select({ id: addresses.id }).from(addresses).where(ownerAddresses).orderBy(addresses.id).limit(1);
      if (replacement) {
        await tx.update(addresses).set({ isDefault: true }).where(and(eq(addresses.id, replacement.id), ownerAddresses));
      }
    }
  });
  redirect("/akun/alamat");
}
