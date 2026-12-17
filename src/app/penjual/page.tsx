import { Suspense } from "react";
import { AccountPanel } from "@/components/auth/account-panel";
import { AuthLoading } from "@/components/auth/auth-shell";
import { requireRole } from "@/lib/access";

async function Seller() {
  const user = await requireRole("seller");
  return <AccountPanel title="Area penjual" name={user.name} />;
}

export default function SellerPage() {
  return <Suspense fallback={<AuthLoading />}><Seller /></Suspense>;
}
