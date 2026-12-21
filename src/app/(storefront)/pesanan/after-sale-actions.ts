"use server";

import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { getOrder } from "@/server/orders";
import { encodeReturnEvidence, requestReturn } from "@/server/returns";
import { updateCourierTracking } from "@/server/tracking";

async function ownedOrder(id: number) {
  const user = await requireUser();
  const order = checkoutId.safeParse(id);
  if (!order.success || !await getOrder(user.id, order.data)) notFound();
  return user;
}

export async function submitReturn(id: number, data: FormData) {
  const user = await ownedOrder(id);
  const path = `/pesanan/${id}`;
  const reason = z.string().trim().min(10).max(1000).safeParse(data.get("reason"));
  if (!reason.success) redirect(path + "?retur=invalid#retur");
  const photo = data.get("evidence");
  let evidence: string | null = null;
  if (photo instanceof File && photo.size > 0) {
    try {
      evidence = await encodeReturnEvidence(photo);
    } catch {
      redirect(path + "?retur=bukti#retur");
    }
  }
  const saved = await requestReturn(user.id, id, reason.data, evidence);
  redirect(path + (saved ? "#retur" : "?retur=tidak-tersedia#retur"));
}

export async function refreshTracking(id: number) {
  const user = await ownedOrder(id);
  const result = await updateCourierTracking(user.id, id);
  redirect(`/pesanan/${id}?lacak=${result}#pengiriman`);
}
