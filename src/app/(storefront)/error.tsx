"use client";

import { Button } from "@/components/ui/controls";
import { ErrorState } from "@/components/ui/feedback";

export default function StorefrontError({ reset }: { reset: () => void }) {
  return <div className="pt-4"><ErrorState title="Katalog belum dapat dimuat">
    <Button variant="outline" onClick={reset}>Coba lagi</Button>
  </ErrorState></div>;
}
