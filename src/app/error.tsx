"use client";

import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/controls";
import { ErrorState } from "@/components/ui/feedback";

export default function RouteError({ reset }: { reset: () => void }) {
  return <AuthShell>
    <ErrorState title="Halaman belum dapat dimuat">
      <Button variant="outline" onClick={reset}>Coba lagi</Button>
    </ErrorState>
  </AuthShell>;
}
