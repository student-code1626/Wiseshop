import { and, eq, isNull, lte, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orders, shipments } from "@/db/schema";

export function trackingCourier(label: string) {
  const courier = label.toLowerCase().trim();
  if (/^jne\b/.test(courier)) return "jne";
  if (/^j\s*(?:&|and)\s*t\b/.test(courier)) return "jnt";
  if (/^sicepat\b/.test(courier)) return "sicepat";
}

const trackingResponse = z.object({
  success: z.literal(true),
  waybill_id: z.string(),
  courier: z.object({ company: z.string() }),
  history: z.array(z.object({
    note: z.string().trim().min(1).max(500),
    updated_at: z.iso.datetime({ offset: true }),
  })).max(300),
});

export async function updateCourierTracking(buyerId: string, orderId: number) {
  const db = getDb();
  const [shipment] = await db.select({ id: shipments.id, courier: shipments.courier, resi: shipments.trackingNumber }).from(shipments)
    .innerJoin(orders, eq(orders.id, shipments.orderId)).where(and(eq(orders.id, orderId), eq(orders.userId, buyerId)));
  const key = process.env.BITESHIP_API_KEY;
  const courier = shipment && trackingCourier(shipment.courier);
  if (!shipment?.resi || !courier || !key) return "unavailable";
  const id = eq(shipments.id, shipment.id);
  const [reservation] = await db.update(shipments).set({ trackingCheckedAt: new Date() }).where(and(id, or(
    isNull(shipments.trackingCheckedAt), lte(shipments.trackingCheckedAt, new Date(Date.now() - 30 * 60_000)),
  )));
  if (reservation.affectedRows !== 1) return "recent";
  try {
    const response = await fetch(`https://api.biteship.com/v1/trackings/${encodeURIComponent(shipment.resi)}/couriers/${courier}`, {
      headers: { Authorization: key, Accept: "application/json" }, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return "failed";
    const tracking = trackingResponse.safeParse(await response.json());
    if (!tracking.success || tracking.data.waybill_id !== shipment.resi || tracking.data.courier.company.toLowerCase() !== courier) return "failed";
    const history = tracking.data.history.map(({ note, updated_at }) => ({ note, at: new Date(updated_at).toISOString() }));
    history.sort((a, b) => b.at.localeCompare(a.at));
    await db.update(shipments).set({ courierHistory: history.slice(0, 40) }).where(and(id, eq(shipments.trackingNumber, shipment.resi)));
    return "updated";
  } catch {
    return "failed";
  }
}
