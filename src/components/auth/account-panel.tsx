import Link from "next/link";
import type { ReactNode } from "react";
import { authLink, AuthShell } from "./auth-shell";
import { SignOut } from "./sign-out";

export function AccountPanel({ title, name, children }: { title: string; name: string; children?: ReactNode }) {
  return (
    <AuthShell>
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-extrabold">{title}</h1>
        <p className="break-words">Halo, {name}.</p>
        {children}
        <div className="flex flex-wrap items-center gap-x-4">
          <Link href="/" className={authLink}>Kembali ke beranda</Link>
          <SignOut />
        </div>
      </div>
    </AuthShell>
  );
}
