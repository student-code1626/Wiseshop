import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getAuth } from "./auth";
import type { Role } from "./access-paths";

export async function getUser(requestHeaders: Headers) {
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
    query: { disableCookieCache: true, disableRefresh: true },
  });
  return session?.user.emailVerified && !session.user.suspendedAt ? session.user : null;
}

export async function requireUser() {
  const user = await getUser(await headers());
  if (!user) redirect("/masuk");
  return user;
}

export async function requireRole(role: Role) {
  const user = await requireUser();
  if (user.role !== role) notFound();
  return user;
}
