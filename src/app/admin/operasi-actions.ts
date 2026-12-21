"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { PaymentPermissionDenied } from "@/server/payment";
import { updatePayout } from "@/server/payouts";
import { attemptOnlineRefund, confirmManualRefund, decideReturn } from "@/server/returns";

const proofReference = z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9 ./_-]{2,99}$/);

export async function operateReturn(id: number, data: FormData) {
  await requireRole("admin");
  const order = checkoutId.safeParse(id);
  const operation = z.enum(["approved", "rejected", "online", "manual"]).safeParse(data.get("intent"));
  const detail = z.string().trim().max(500).safeParse(data.get("detail") ?? "");
  if (!order.success || !operation.success || !detail.success) redirect("/admin/retur?status=invalid");
  let result: string;
  try {
    if (operation.data === "online") {
      result = await attemptOnlineRefund(order.data);
    } else if (operation.data === "manual") {
      const proof = proofReference.safeParse(detail.data);
      result = proof.success && await confirmManualRefund(order.data, proof.data) ? "refunded" : "invalid";
    } else {
      result = detail.data && await decideReturn(order.data, operation.data, detail.data) ? "saved" : "invalid";
    }
  } catch (error) {
    result = error instanceof PaymentPermissionDenied ? "permission" : "failed";
  }
  redirect(`/admin/retur?status=${result}#retur-${id}`);
}

export async function operatePayout(id: number, data: FormData) {
  await requireRole("admin");
  const input = z.object({
    id: checkoutId, intent: z.enum(["approve", "paid", "reject"]), detail: z.string().trim().max(500),
  }).safeParse({ id, intent: data.get("intent"), detail: data.get("detail") ?? "" });
  if (!input.success) redirect("/admin/pencairan?status=invalid");
  const { intent, detail } = input.data;
  if ((intent === "paid" && !proofReference.safeParse(detail).success) || (intent === "reject" && detail.length < 3)) {
    redirect("/admin/pencairan?status=invalid");
  }
  const changed = await updatePayout(input.data.id, intent, detail).catch(() => false);
  redirect(`/admin/pencairan?status=${changed ? "saved" : "invalid"}#pencairan-${id}`);
}
