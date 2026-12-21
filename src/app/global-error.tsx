"use client";

import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/controls";
import { ErrorState } from "@/components/ui/feedback";
import "./globals.css";

export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="id"><body><AuthShell>
    <ErrorState title="WiseShop belum dapat dimuat">
      <Button variant="outline" onClick={reset}>Coba lagi</Button>
    </ErrorState>
  </AuthShell></body></html>;
}
