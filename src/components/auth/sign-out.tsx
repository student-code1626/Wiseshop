"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { authSecondary } from "./auth-shell";

export function SignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (!error) {
        router.replace("/masuk");
        router.refresh();
        return;
      }
    } catch {
      // A disconnected client can retry after the connection recovers.
    }
    setFailed(true);
    setPending(false);
  }

  return (
    <>
      <button type="button" className={authSecondary} disabled={pending} onClick={signOut}>
        {pending ? "Memproses…" : "Keluar"}
      </button>
      {failed && <p role="alert" className="text-sm text-destructive">Tidak dapat keluar. Coba lagi.</p>}
    </>
  );
}
