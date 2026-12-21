import { z } from "zod";

export const paymentWindowMinutes = 60;

export const bankPaymentMethod = z.enum(["bca", "bni", "bri"]);
export type BankPaymentMethod = z.infer<typeof bankPaymentMethod>;
export type PaymentMethod = BankPaymentMethod | "snap" | "local";

export const paymentMethods: Record<PaymentMethod, string> = {
  bca: "BCA Virtual Account",
  bni: "BNI Virtual Account",
  bri: "BRI Virtual Account",
  snap: "Semua kanal Midtrans",
  local: "Pembayaran Uji Lokal",
};
