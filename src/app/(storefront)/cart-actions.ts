"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUser, requireUser } from "@/lib/access";
import { cartQuantity, checkoutHref, checkoutId } from "@/lib/checkout-input";
import { changeCart, isAvailable, readDirectItem } from "@/server/cart";

const productSlug = z.string().regex(/^[a-z0-9-]{1,180}$/);

export async function addCartItem(formData: FormData) {
  const slug = productSlug.safeParse(formData.get("slug"));
  if (!slug.success) redirect("/cari");
  const product = "/produk/" + slug.data;
  const user = await getUser(await headers());
  if (!user) redirect("/masuk?lanjut=" + encodeURIComponent(product));
  const variant = checkoutId.safeParse(formData.get("variantId"));
  const quantity = cartQuantity.safeParse(formData.get("quantity") ?? 1);
  if (!variant.success || !quantity.success) redirect("/keranjang?status=stok");
  if (formData.get("intent") === "buy") {
    const [line] = await readDirectItem(variant.data, quantity.data);
    if (!line || line.slug !== slug.data || !isAvailable(line) || line.stock < quantity.data) redirect("/keranjang?status=stok");
    redirect(checkoutHref({ kind: "direct", variantId: variant.data, quantity: quantity.data }));
  }
  if (!await changeCart(user.id, variant.data, quantity.data, "add", slug.data)) redirect("/keranjang?status=stok");
  redirect("/keranjang?status=ditambahkan");
}

export async function updateCartItem(variantId: number, amount: number, intent: "set" | "remove") {
  const user = await requireUser();
  const variant = checkoutId.safeParse(variantId);
  const quantity = cartQuantity.safeParse(amount);
  const validIntent = z.enum(["set", "remove"]).safeParse(intent);
  if (!variant.success || !validIntent.success || !quantity.success) return false;
  const saved = await changeCart(user.id, variant.data, intent === "remove" ? 0 : quantity.data, intent);
  revalidatePath("/", "layout");
  return saved;
}
