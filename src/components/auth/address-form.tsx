"use client";

import { useEffect, useState } from "react";
import { saveAddress } from "@/app/akun/alamat/actions";
import { Button, Input } from "@/components/ui/controls";
import { addressRegionRoute, type AddressRegion } from "@/lib/address-region";
import type { addresses } from "@/db/schema";

type Address = typeof addresses.$inferSelect;
type SearchResult = { query: string; matches: AddressRegion[]; failed?: boolean };

export function AddressForm({ address, checkout, selection }: { address?: Address; checkout: boolean; selection?: string }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchResult>();
  const [selected, setSelected] = useState<AddressRegion>();
  const searchTerm = query.trim();
  const result = search?.query === searchTerm ? search : undefined;
  const region = selected ?? address;

  useEffect(() => {
    if (searchTerm.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(addressRegionRoute + "?q=" + encodeURIComponent(searchTerm), { signal: controller.signal });
        if (!response.ok) throw new Error("Address region search failed.");
        const matches: AddressRegion[] = await response.json();
        if (!controller.signal.aborted) setSearch({ query: searchTerm, matches });
      } catch {
        if (!controller.signal.aborted) setSearch({ query: searchTerm, matches: [], failed: true });
      }
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [searchTerm]);

  return <form action={saveAddress} className="grid gap-4 sm:grid-cols-2">
    {address && <input type="hidden" name="id" value={address.id} />}
    {checkout && <input type="hidden" name="lanjut" value="checkout" />}
    {selection && <input type="hidden" name="pilih" value={selection} />}
    <input type="hidden" name="region" value={selected?.code ?? ""} />
    <label className="grid gap-1 text-sm">Nama penerima
      <Input name="recipient" maxLength={160} required autoComplete="shipping name" defaultValue={address?.recipient} />
    </label>
    <label className="grid gap-1 text-sm">Nomor HP
      <Input name="phone" type="tel" maxLength={24} required autoComplete="shipping tel" defaultValue={address?.phone} />
    </label>
    <fieldset className="grid min-w-0 gap-2 sm:col-span-2">
      <legend className="mb-1 text-sm font-bold">Wilayah pengiriman</legend>
      <label className="grid gap-1 text-sm">Cari wilayah atau kode pos
        <Input type="search" value={query} maxLength={100} autoComplete="off"
          placeholder="Contoh Cileungsi, Bogor, atau 16820"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
      </label>
      {searchTerm.length >= 2 && <div className="grid min-w-0 gap-2">
        {!result && <p role="status" className="text-sm text-muted-foreground">Mencari wilayah…</p>}
        {result?.failed && <p role="alert" className="text-sm text-promo">Pencarian wilayah gagal. Ubah kata kunci untuk mencoba lagi.</p>}
        {result && !result.failed && !result.matches.length && <p role="status" className="text-sm text-muted-foreground">
          Wilayah belum ditemukan. Coba kata kunci lain atau kode pos.
        </p>}
        {!!result?.matches.length && <ul aria-label="Pilihan wilayah" className="max-h-64 overflow-y-auto rounded-card border border-border bg-card p-1.5 shadow-card">
          {result.matches.map((match) => <li key={match.code}>
            <button type="button" className="grid min-h-11 w-full min-w-0 gap-1 rounded-md px-3 py-2 text-left text-sm hover:bg-brand-tint focus-visible:bg-brand-tint"
              onClick={() => { setSelected(match); setQuery(""); setSearch(undefined); }}>
              <span className="font-bold">{match.village} · {match.postalCode}</span>
              <span className="wrap-anywhere text-muted-foreground">{match.district}, {match.city}, {match.province}</span>
            </button>
          </li>)}
        </ul>}
      </div>}
      {region && <dl className="grid grid-cols-2 gap-3 rounded-md bg-brand-tint p-3 text-sm sm:grid-cols-3" aria-live="polite">
        {[
          ["Desa / Kelurahan", region.village], ["Kecamatan", region.district], ["Kabupaten / Kota", region.city],
          ["Provinsi", region.province], ["Kode pos", region.postalCode],
        ].map(([label, value]) => <div key={label} className="min-w-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-bold wrap-anywhere">{value || "Belum dipilih"}</dd>
        </div>)}
      </dl>}
    </fieldset>
    <label className="grid gap-1 text-sm sm:col-span-2">Alamat lengkap
      <Input name="streetAddress" maxLength={500} required autoComplete="shipping street-address"
        placeholder="Nama jalan, nomor, RT/RW, atau patokan" defaultValue={address?.streetAddress} />
    </label>
    <label className="grid gap-1 text-sm">Label alamat
      <Input name="label" maxLength={80} required placeholder="Rumah atau Kantor" defaultValue={address?.label} />
    </label>
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} />
      Jadikan alamat utama
    </label>
    <Button type="submit" className="sm:justify-self-start" disabled={!region || searchTerm.length > 0}>
      {checkout ? "Simpan dan Kembali ke Checkout" : "Simpan Alamat"}
    </Button>
  </form>;
}
