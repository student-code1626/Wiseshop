"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

export function CatalogFilters({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div>
    <Button variant="outline" className="mb-3 xl:hidden" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <Icon name="tune" />Filter dan Urutkan
    </Button>
    <div id={id} className={open ? "block" : "hidden xl:block"}>{children}</div>
  </div>;
}
