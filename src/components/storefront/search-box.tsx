"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { suggestProducts } from "@/app/(storefront)/catalog-actions";
import { Button, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

export function SearchBox() {
  const list = useId();
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<{ term: string; items: Awaited<ReturnType<typeof suggestProducts>> }>();

  useEffect(() => {
    if (term.trim().length < 2) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      const items = await suggestProducts(term, "").catch(() => []);
      if (active) setSuggestions({ term, items });
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
  }, [term]);

  const items = open && suggestions?.term === term ? suggestions.items : [];
  return <form action="/cari" role="search" aria-label="Cari produk WiseShop" className="relative flex min-w-0 items-center gap-1 rounded-card bg-card p-1 text-foreground"
    onFocus={() => setOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }} onSubmit={() => setOpen(false)}>
    <Input name="q" aria-label="Cari laptop, novel, jam tangan" placeholder="Cari laptop, novel, jam tangan..." type="search" maxLength={100}
      value={term} onChange={(event) => { setTerm(event.target.value); setOpen(true); }} aria-controls={items.length ? list : undefined}
      autoComplete="off" className="min-w-0 flex-1 border-0 px-3" />
    {!!items.length && <ul id={list} aria-label="Saran produk" className="absolute inset-x-0 top-full z-50 mt-2 max-h-[55dvh] overflow-auto rounded-card border border-border bg-card p-1.5 shadow-lg">
      {items.map(({ name, slug }) => <li key={slug}><Link href={"/produk/" + slug} onClick={() => setOpen(false)}
        className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm hover:bg-brand-tint focus-visible:bg-brand-tint">
        <Icon name="search" className="shrink-0 text-brand-dark" /><span className="line-clamp-2">{name}</span>
      </Link></li>)}
    </ul>}
    <Link href="/wiseai" prefetch={false}
      className="hidden min-h-11 shrink-0 items-center gap-1 rounded-full bg-brand-dark px-3 text-xs font-semibold text-card xl:inline-flex">
      <Icon name="auto_awesome" className="!text-base" />Tanya WiseAI
    </Link>
    <Button type="submit" variant="secondary" aria-label="Cari produk" className="size-11 shrink-0 p-0"><Icon name="search" /></Button>
  </form>;
}
