"use client";

import Link from "next/link";
import { createContext, Suspense, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Button, buttonClass } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

const key = "wiseshop.compare";
const Selection = createContext<string[]>([]);

function subscribe(change: () => void) {
  window.addEventListener(key, change);
  return () => window.removeEventListener(key, change);
}

function readSelection() {
  try { return sessionStorage.getItem(key) ?? ""; }
  catch { return ""; }
}

let temporarySelection: string | undefined;

function saveSelection(slugs: string[]) {
  const value = slugs.join(",");
  if ((temporarySelection ?? readSelection()) === value) return;
  try { sessionStorage.setItem(key, value); temporarySelection = undefined; }
  catch { temporarySelection = value; }
  window.dispatchEvent(new Event(key));
}

function compareLink(slugs: string[]) {
  const query = new URLSearchParams(slugs.map((slug) => ["p", slug]));
  return "/bandingkan?" + query;
}

export function SyncComparison({ slugs }: { slugs: string[] }) {
  useEffect(() => saveSelection(slugs), [slugs]);
  return null;
}

export function ResumeComparison() {
  const selection = useContext(Selection);
  if (!selection.length) return null;
  return <Link href={compareLink(selection)} className={buttonClass("secondary")}>Lanjutkan Perbandingan ({selection.length})</Link>;
}

export function CompareSelection({ children }: { children: ReactNode }) {
  const saved = useSyncExternalStore(subscribe, () => temporarySelection ?? readSelection(), () => "");
  return <Selection.Provider value={saved.split(",").filter((slug) => /^[a-z0-9-]+$/.test(slug)).slice(0, 4)}>
    {children}
    <Suspense fallback={null}><CompareLink /></Suspense>
  </Selection.Provider>;
}

function CompareLink() {
  const selection = useContext(Selection);
  const path = usePathname();
  if (selection.length < 2 || !(path === "/" || path === "/cari" || /^\/(produk|kategori|toko)\//.test(path))) return null;
  return <Link href={compareLink(selection)} className={buttonClass("secondary", "fixed bottom-[calc(var(--storefront-dock)+4.5rem)] left-3 z-30 shadow-card lg:bottom-[calc(var(--storefront-dock)+1.5rem)] lg:right-36 lg:left-auto")}>
    <Icon name="compare_arrows" /> Bandingkan ({selection.length})
  </Link>;
}

export function CompareButton({ slug, name, compact = false }: { slug: string; name: string; compact?: boolean }) {
  const selection = useContext(Selection);
  const selected = selection.includes(slug);
  function toggle() {
    saveSelection(selected ? selection.filter((entry) => entry !== slug) : [...selection, slug].slice(0, 4));
  }
  return <Button variant={compact ? "ghost" : "outline"} className={compact ? "mt-1 w-full px-1 text-xs" : "justify-self-start"}
    aria-label={selected ? "Hapus " + name + " dari perbandingan" : "Bandingkan " + name}
    aria-pressed={selected} disabled={!selected && selection.length >= 4} onClick={toggle}>
    <Icon name={selected ? "check" : "compare_arrows"} className="!text-lg" />
    {selected ? "Dipilih" : selection.length >= 4 ? "Maks. 4 produk" : "Bandingkan"}
  </Button>;
}
