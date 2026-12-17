import { notificationInput, syncPayment, validNotification } from "@/server/payment";

export async function POST(request: Request) {
  if (!process.env.MIDTRANS_SERVER_KEY) return new Response(null, { status: 503 });
  const body = notificationInput.safeParse(await request.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  if (!validNotification(body.data)) return new Response(null, { status: 403 });
  try {
    await syncPayment(body.data.order_id);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
