import { Icon } from "@/components/ui/icon";
import type { getStoreRating } from "@/server/products";

const number = new Intl.NumberFormat("id-ID");
const score = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export function StoreRating({ rating, reviewCount, demoReviewCount, soldCount }: Awaited<ReturnType<typeof getStoreRating>>) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      {rating === null ? "Toko belum memiliki ulasan" : <>
        <Icon name="star" className="!text-xs text-warning" />
        <span><strong className="text-foreground">{score.format(rating)}/5</strong> rating toko</span>
        <span>· {number.format(reviewCount)} ulasan{demoReviewCount > 0 && <> ({number.format(demoReviewCount)} demo)</>}</span>
      </>}
      <span>· {number.format(soldCount)} barang terjual</span>
    </p>
  );
}
