"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { WiseChat } from "./wise-chat";

export function WiseQuickPanel() {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  return <div className="fixed right-5 bottom-[calc(var(--storefront-dock)+1.25rem)] z-30 hidden justify-items-end gap-2 lg:grid">
    {started && <section id="wise-quick-panel" hidden={!open}
      className="w-96 max-w-[calc(100vw-2.5rem)] rounded-card border border-border bg-card p-4 shadow-card"
      aria-label="Panel WiseAI">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading font-bold">WiseAI</h2>
        <Link href="/wiseai" className="text-sm font-bold text-brand-dark">Buka Halaman WiseAI</Link>
      </div>
      <WiseChat compact />
    </section>}
    <Button type="button" variant="secondary" aria-expanded={open} aria-controls={started ? "wise-quick-panel" : undefined}
      onClick={() => { setStarted(true); setOpen((previous) => !previous); }}>
      <Icon name={open ? "close" : "auto_awesome"} />{open ? "Tutup WiseAI" : "WiseAI"}
    </Button>
  </div>;
}
