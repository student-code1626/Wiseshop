import { z } from "zod";

export const checkoutId = z.coerce.number().int().min(1).max(4_294_967_295);
export const cartQuantity = z.coerce.number().int().min(1).max(99);
export const checkoutItemLimit = 100;

export type CheckoutSelection =
  | { kind: "cart"; variantIds: number[] }
  | { kind: "direct"; variantId: number; quantity: number };

const itemList = z.array(checkoutId).min(1).max(checkoutItemLimit);

export function readCheckoutSelection(value: unknown, items?: unknown): CheckoutSelection | undefined {
  if (typeof value === "string" && value.length <= 1105) {
    if (value.startsWith("cart:")) items = value.slice(5).split(",");
    else {
      const direct = /^direct:(\d{1,10}):(\d{1,2})$/.exec(value);
      if (!direct) return;
      const variant = checkoutId.safeParse(direct[1]);
      const quantity = cartQuantity.safeParse(direct[2]);
      if (variant.success && quantity.success) return { kind: "direct", variantId: variant.data, quantity: quantity.data };
      return;
    }
  } else if (value !== undefined && value !== null) {
    return;
  }
  const parsed = itemList.safeParse(Array.isArray(items) ? items : [items]);
  if (parsed.success) return { kind: "cart", variantIds: [...new Set(parsed.data)] };
}

export function checkoutSelectionValue(selection: CheckoutSelection) {
  return selection.kind === "cart" ? `cart:${selection.variantIds.join(",")}`
    : `direct:${selection.variantId}:${selection.quantity}`;
}

export function checkoutHref(selection?: CheckoutSelection, extras?: Record<string, string>) {
  const query = new URLSearchParams(extras);
  if (selection) query.set("pilih", checkoutSelectionValue(selection));
  return query.size ? "/checkout?" + query : "/checkout";
}

export const addressInput = z.object({
  label: z.string().trim().min(1).max(80),
  recipient: z.string().trim().min(1).max(160),
  phone: z.string().trim().regex(/^\+?[\d ()-]{8,23}$/),
  region: z.string().trim().max(20),
  streetAddress: z.string().trim().min(1).max(500),
  isDefault: z.boolean(),
});
