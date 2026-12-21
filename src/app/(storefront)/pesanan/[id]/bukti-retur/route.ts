import { and, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { orderReturns, orders, stores } from "@/db/schema";
import { getUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [account, { id }] = await Promise.all([getUser(request.headers), params]);
  const key = checkoutId.safeParse(id);
  if (!account || !key.success) return new Response(null, { status: 404 });
  const access = account.role === "admin" ? undefined : or(eq(orders.userId, account.id),
    account.role === "seller" ? and(eq(stores.ownerId, account.id), eq(stores.status, "approved")) : undefined);
  const [row] = await getDb().select({ image: orderReturns.evidence }).from(orderReturns)
    .innerJoin(orders, eq(orders.id, orderReturns.orderId)).innerJoin(stores, eq(stores.id, orders.storeId))
    .where(and(eq(orderReturns.orderId, key.data), access));
  if (!row?.image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(row.image, "base64")), { headers: {
    "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
}
