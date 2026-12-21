"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { requestPayout } from "@/server/payouts";
import { respondToReturn } from "@/server/returns";

export async function sellerReturnNote(id: number, data: FormData) {
  const account = await requireRole("seller");
  const order = checkoutId.safeParse(id);
  const note = z.string().trim().min(3).max(500).safeParse(data.get("note"));
  const result = order.success && note.success && await respondToReturn(account.id, order.data, note.data);
  redirect(`/penjual/retur?status=${result ? "saved" : "invalid"}#retur-${id}`);
}

export async function submitPayout(data: FormData) {
  const account = await requireRole("seller");
  const input = z.object({
    amount: checkoutId, bank: z.string().trim().min(2).max(80),
    accountNumber: z.string().trim().regex(/^\d{5,32}$/), accountHolder: z.string().trim().min(2).max(120),
  }).safeParse(Object.fromEntries(data));
  const result = input.success && await requestPayout(account.id, input.data);
  redirect(`/penjual/saldo?status=${result ? "saved" : "invalid"}`);
}
