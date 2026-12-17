"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser, requireUser } from "@/lib/access";
import { cartQuantity, checkoutId } from "@/lib/checkout-input";
import { changeCart } from "@/server/cart";

const productSlug = z.string().regex(/^[a-z0-9-]{1,180}$/);

export async function addCartItem(formData: FormData) {
  const slug = productSlug.safeParse(formData.get("slug"));
  if (!slug.success) redirect("/cari");
  const product = "/produk/" + slug.data;
  const user = await getUser(await headers());
  if (!user) redirect("/masuk?lanjut=" + encodeURIComponent(product));
  const variant = checkoutId.safeParse(formData.get("variantId"));
  const quantity = cartQuantity.safeParse(formData.get("quantity") ?? 1);
  if (!variant.success || !quantity.success || !await changeCart(user.id, variant.data, quantity.data, "add")) {
    redirect("/keranjang?status=stok");
  }
  redirect(formData.get("intent") === "buy" ? "/checkout" : "/keranjang?status=ditambahkan");
}

export async function updateCartItem(formData: FormData) {
  const user = await requireUser();
  const variant = checkoutId.safeParse(formData.get("variantId"));
  const quantity = cartQuantity.safeParse(formData.get("quantity"));
  if (variant.success && formData.get("intent") === "remove") {
    await changeCart(user.id, variant.data, 0, "remove");
    redirect("/keranjang");
  }
  if (variant.success && quantity.success && await changeCart(user.id, variant.data, quantity.data, "set")) {
    redirect("/keranjang");
  }
  redirect("/keranjang?status=stok");
}
