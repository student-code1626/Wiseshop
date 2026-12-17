import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { buttonClass } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/feedback";

export default function NotFound() {
  return <AuthShell>
    <EmptyState title="Halaman tidak ditemukan">
      <Link href="/" className={buttonClass("outline")}>Kembali ke beranda</Link>
    </EmptyState>
  </AuthShell>;
}
