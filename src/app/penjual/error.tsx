"use client";

import { Button } from "@/components/ui/controls";
import { ErrorState } from "@/components/ui/feedback";

export default function SellerError({ reset }: { reset: () => void }) {
  return <ErrorState title="Halaman Seller Center belum dapat dimuat">
    <Button variant="outline" onClick={reset}>Coba lagi</Button>
  </ErrorState>;
}
