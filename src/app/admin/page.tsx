import { Suspense } from "react";
import { AccountPanel } from "@/components/auth/account-panel";
import { AuthLoading } from "@/components/auth/auth-shell";
import { requireRole } from "@/lib/access";

async function Admin() {
  const user = await requireRole("admin");
  return <AccountPanel title="Area admin" name={user.name} />;
}

export default function AdminPage() {
  return <Suspense fallback={<AuthLoading />}><Admin /></Suspense>;
}
