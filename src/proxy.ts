import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/access";
import { roleForPath } from "@/lib/access-paths";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const user = await getUser(request.headers);

  if (!user) {
    const login = new URL("/masuk", request.url);
    login.searchParams.set("lanjut", pathname + search);
    return NextResponse.redirect(login);
  }

  const requiredRole = roleForPath(pathname);
  if (requiredRole && user.role !== requiredRole) {
    return new NextResponse("Anda tidak memiliki akses ke halaman ini.", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
    });
  }
}

export const config = {
  matcher: ["/penjual/:path*", "/admin/:path*", "/keranjang/:path*", "/checkout/:path*", "/pesanan/:path*", "/akun/:path*", "/wiseai/:path*", "/wishlist"],
};
