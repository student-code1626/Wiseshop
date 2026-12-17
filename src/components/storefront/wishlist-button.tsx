"use client";

import { useActionState } from "react";
import { setWishlist } from "@/app/(storefront)/catalog-actions";
import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

export function WishlistButton({ slug, initial = false }: { slug: string; initial?: boolean }) {
  const [state, submit, pending] = useActionState(setWishlist, {});
  const saved = state.saved ?? initial;
  return <form action={submit} className="space-y-1">
    <input type="hidden" name="slug" value={slug} />
    <input type="hidden" name="intent" value={saved ? "remove" : "save"} />
    <Button type="submit" variant="outline" loading={pending} aria-pressed={saved}>
      <Icon name={saved ? "favorite" : "favorite_border"} />{saved ? "Hapus dari Wishlist" : "Simpan ke Wishlist"}
    </Button>
    {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
    {state.saved !== undefined && !state.error && <span role="status" className="sr-only">{saved ? "Produk disimpan" : "Produk dihapus"}</span>}
  </form>;
}
