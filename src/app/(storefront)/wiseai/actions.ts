"use server";

import { redirect, notFound } from "next/navigation";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { deleteWiseConversation } from "@/server/wise-history";

export async function removeConversation(id: number) {
  const user = await requireUser();
  const parsed = checkoutId.safeParse(id);
  if (!parsed.success || !await deleteWiseConversation(user.id, parsed.data)) notFound();
  redirect("/wiseai");
}
