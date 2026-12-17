import Link from "next/link";
import type { HomeCategory } from "@/server/home";
import { EmptyState } from "@/components/ui/feedback";
import { Icon } from "@/components/ui/icon";

const categoryIcons: Record<string, string> = {
  laptop: "laptop_windows", hp: "smartphone", tablet: "tablet_android", gadget: "headphones",
  novel: "auto_stories", komik: "book_2", buku: "menu_book", "jam-tangan": "watch",
  elektronik: "devices", "buku-dan-bacaan": "collections_bookmark",
};

export function categoryLink(slug: string) {
  return "/?kategori=" + encodeURIComponent(slug) + "#hasil";
}

export function CategoryGrid({ categories }: { categories: HomeCategory[] }) {
  return categories.length ? (
    <nav aria-label="Kategori produk" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5 lg:gap-3">
      {categories.map(({ id, name, slug }) => (
        <Link href={categoryLink(slug)} key={id}
          className="flex min-h-11 min-w-0 items-center gap-2 rounded-md border border-border bg-card p-2.5 text-xs font-medium hover:border-brand-dark hover:bg-brand-tint">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-tint text-brand-dark">
            <Icon name={categoryIcons[slug] ?? "category"} />
          </span>
          {name}
        </Link>
      ))}
    </nav>
  ) : <EmptyState title="Belum ada kategori" />;
}
