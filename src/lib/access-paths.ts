export type Role = "buyer" | "seller" | "admin";

const protectedPaths = ["/penjual", "/admin", "/keranjang", "/checkout", "/pesanan", "/akun", "/wiseai", "/wishlist"];

function isWithin(path: string, root: string) {
  return path === root || path.startsWith(root + "/");
}

export function roleForPath(path: string): Role | undefined {
  if (isWithin(path, "/admin")) return "admin";
  if (isWithin(path, "/penjual") && path !== "/penjual/daftar") return "seller";
}

export function roleHome(role: Role) {
  if (role === "admin") return "/admin";
  if (role === "seller") return "/penjual";
  return "/akun";
}

export function afterSignIn(candidate: string | null) {
  if (candidate && candidate.startsWith("/") && !candidate.startsWith("//") && !/[\\\u0000-\u001f]/.test(candidate)) {
    const url = new URL(candidate, "http://localhost");
    if (protectedPaths.some((path) => isWithin(url.pathname, path)) || /^\/produk\/[a-z0-9-]+$/.test(url.pathname)) {
      return url.pathname + url.search;
    }
  }
  return "/akun?masuk=1";
}
