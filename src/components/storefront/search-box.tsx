"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { suggestProducts } from "@/app/(storefront)/catalog-actions";
import { Button, Input, Select } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

export function SearchBox() {
  const list = useId();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const [suggestions, setSuggestions] = useState<{ term: string; category: string; items: string[] }>({ term: "", category: "", items: [] });

  useEffect(() => {
    if (term.trim().length < 2) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      const items = await suggestProducts(term, category).catch(() => []);
      if (active) setSuggestions({ term, category, items });
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
  }, [term, category]);

  return <form action="/cari" role="search" aria-label="Cari produk WiseShop" className="flex min-w-0 items-center gap-1 rounded-card bg-card p-1 text-foreground">
    <Select aria-label="Kategori pencarian" name="kategori" value={category} onChange={(event) => setCategory(event.target.value)}
      className="hidden w-auto shrink-0 border-0 lg:block">
      <option value="">Semua</option>
      <option value="elektronik">Elektronik</option>
      <option value="buku-dan-bacaan">Buku</option>
      <option value="jam-tangan">Jam tangan</option>
    </Select>
    <Input name="q" aria-label="Cari laptop, novel, jam tangan" placeholder="Cari laptop, novel, jam tangan..." type="search" maxLength={100}
      value={term} onChange={(event) => setTerm(event.target.value)} list={list} autoComplete="off" className="min-w-0 flex-1 border-0 px-2" />
    <datalist id={list}>{suggestions.term === term && suggestions.category === category &&
      [...new Set(suggestions.items)].map((name) => <option key={name} value={name} />)}</datalist>
    <Link href="/wiseai" prefetch={false}
      className="hidden min-h-11 shrink-0 items-center gap-1 rounded-full bg-brand-dark px-3 text-xs font-semibold text-card xl:inline-flex">
      <Icon name="auto_awesome" className="!text-base" />Tanya WiseAI
    </Link>
    <Button type="submit" variant="secondary" aria-label="Cari produk" className="size-11 shrink-0 p-0"><Icon name="search" /></Button>
  </form>;
}
