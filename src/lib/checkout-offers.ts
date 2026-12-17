import { formatRupiah } from "./utils";

export const memberTiers = [
  { name: "Bronze", minimum: 0 },
  { name: "Silver", minimum: 500_000 },
  { name: "Gold", minimum: 2_000_000 },
] as const;

export function memberTier(spend: number) {
  return spend >= memberTiers[2].minimum ? 2 : spend >= memberTiers[1].minimum ? 1 : 0;
}

export type CheckoutOffer = {
  id: number;
  code: string;
  storeId: number | null;
  benefit: "discount" | "shipping" | "cashback";
  memberTier: number;
  discountType: "fixed" | "percent";
  discountValue: number;
  minimumSubtotal: number;
  maximumDiscount: number | null;
};

export function offerLabel(offer: CheckoutOffer) {
  const value = offer.discountType === "fixed" ? formatRupiah(offer.discountValue) : offer.discountValue + "%";
  if (offer.benefit === "shipping" && offer.discountType === "percent" && offer.discountValue === 100) {
    return "Gratis ongkir" + (offer.maximumDiscount === null ? "" : " hingga " + formatRupiah(offer.maximumDiscount));
  }
  return { discount: "Diskon belanja ", shipping: "Potongan ongkir ", cashback: "Cashback simulasi " }[offer.benefit] + value;
}

export function checkoutTotals(subtotal: number, shipping: number, offer?: CheckoutOffer) {
  const base = offer?.benefit === "shipping" ? shipping : subtotal;
  const nominal = offer ? offer.discountType === "fixed" ? offer.discountValue : Math.floor(base * offer.discountValue / 100) : 0;
  const value = Math.min(base, nominal, offer?.maximumDiscount ?? base);
  const shippingDiscount = offer?.benefit === "shipping" ? value : 0;
  const cashback = offer?.benefit === "cashback" ? value : 0;
  const discount = offer?.benefit === "discount" ? value : 0;
  return { subtotal, shipping, shippingDiscount, cashback, discount, total: subtotal + shipping - shippingDiscount - discount };
}
