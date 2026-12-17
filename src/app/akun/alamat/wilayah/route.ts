import { z } from "zod";
import { getUser } from "@/lib/access";
import { searchAddressRegions } from "@/server/address-regions";

export async function GET(request: Request) {
  if (!await getUser(request.headers)) return new Response(null, { status: 401 });
  const query = z.string().trim().min(2).max(100).safeParse(new URL(request.url).searchParams.get("q"));
  if (!query.success) return Response.json([]);
  return Response.json(await searchAddressRegions(query.data), { headers: { "Cache-Control": "private, no-store" } });
}
