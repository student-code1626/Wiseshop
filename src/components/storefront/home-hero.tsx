import Link from "next/link";
import { Badge, Button, Chip, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

const quickPrompts = [
  { label: "Laptop budget 15 juta", mobile: "Laptop 15jt", query: "Laptop budget 15 juta" },
  { label: "Novel di bawah 100 ribu", mobile: "Novel < 100rb", query: "Novel di bawah 100 ribu" },
  { label: "Jam tahan air 1 juta", mobile: "Jam 1jt", query: "Jam tahan air 1 juta" },
];

const shortcuts = [
  { label: "Voucher", icon: "confirmation_number", href: "#voucher" },
  { label: "Gratis Ongkir", icon: "local_shipping", href: "#voucher" },
  { label: "Terlaris", icon: "local_fire_department", href: "#untuk-kamu" },
  { label: "Produk Baru", icon: "new_releases", href: "#terbaru" },
  { label: "Toko Terverifikasi", icon: "verified", href: "#toko" },
  { label: "Bandingkan", icon: "compare_arrows", href: "/bandingkan" },
  { label: "Kategori", icon: "grid_view", href: "#kategori" },
  { label: "Mulai Jualan", icon: "storefront", href: "/penjual/daftar" },
];

export function HomeHero() {
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2.05fr)_minmax(0,1fr)]">
        <section aria-labelledby="home-title" className="-mx-4 min-w-0 rounded-b-lg bg-linear-to-br from-brand-dark to-ai-end px-4 py-6 text-card lg:mx-0 lg:min-h-92 lg:rounded-lg lg:px-8 lg:py-8">
          <Badge className="rounded-full bg-card text-brand-dark">
            <Icon name="auto_awesome" className="!text-sm" /><span className="lg:hidden">WiseAI</span><span className="hidden lg:inline">Asisten Belanja WiseAI</span>
          </Badge>
          <h1 id="home-title" className="mt-3 font-heading text-display-mobile font-extrabold lg:mt-4 lg:text-display">Belanja lebih pintar.</h1>
          <p className="mt-2 max-w-[35rem] text-sm">
            Ceritakan kebutuhan dan budget kamu, WiseAI carikan yang paling pas dari produk terverifikasi.
          </p>
          <form action="/wiseai" aria-label="Tanya WiseAI" className="mt-4 flex min-w-0 items-center gap-1 rounded-card bg-card p-1 text-foreground lg:p-2">
            <Icon name="auto_awesome" className="ml-2 hidden text-brand-dark lg:block" />
            <Input name="q" placeholder="Laptop 15jt untuk desain..." aria-label="Kebutuhan dan budget belanja"
              maxLength={500} required className="min-w-0 flex-1 border-0" />
            <Button type="submit" aria-label="Carikan dengan WiseAI" className="shrink-0 px-3 lg:px-6">
              <span className="hidden lg:inline">Carikan</span><Icon name="send" className="!text-base" />
            </Button>
          </form>
          <div className="mt-1 flex flex-wrap gap-x-2">
            {quickPrompts.map(({ label, mobile, query }) => (
              <Chip key={query} href={"/wiseai?q=" + encodeURIComponent(query)}>
                <span className="lg:hidden">{mobile}</span><span className="hidden lg:inline">{label}</span>
              </Chip>
            ))}
          </div>
        </section>
        <div className="hidden min-w-0 grid-rows-2 gap-4 lg:grid">
          <section className="rounded-card border border-border bg-card p-6 shadow-card">
            <div className="flex justify-between gap-2"><Badge>Jaminan Belanja</Badge><Icon name="verified_user" className="!text-2xl text-brand-dark" /></div>
            <h2 className="mt-2 font-heading text-section font-bold">100% Toko Terverifikasi</h2>
            <p className="mt-1 text-detail text-muted-foreground">Belanja dari toko yang telah disetujui WiseShop.</p>
            <Link href="#toko" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-dark hover:underline">Lihat toko pilihan <Icon name="arrow_forward" className="!text-base" /></Link>
          </section>
          <section className="rounded-card border border-border bg-card p-6 shadow-card">
            <div className="flex justify-between gap-2"><Badge tone="promo">Bandingkan Cepat</Badge><Icon name="compare_arrows" className="!text-2xl text-promo" /></div>
            <h2 className="mt-2 font-heading text-section font-bold">Cek Spesifikasi Berdampingan</h2>
            <p className="mt-1 text-detail text-muted-foreground">Bandingkan laptop, HP, atau jam tangan favoritmu sebelum membeli.</p>
            <Link href="/bandingkan" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-dark hover:underline">Bandingkan produk <Icon name="arrow_forward" className="!text-base" /></Link>
          </section>
        </div>
      </div>
      <nav aria-label="Pintasan belanja" className="mt-4 grid grid-cols-4 gap-1 rounded-card border border-border bg-card px-1 py-3 lg:mt-8 lg:grid-cols-8 lg:px-3 lg:py-5">
        {shortcuts.map(({ label, icon, href }, index) => (
          <Link key={label} href={href} prefetch={false}
            className={(index > 2 && label !== "Bandingkan" ? "hidden lg:flex " : "flex ") + "min-h-11 min-w-0 flex-col items-center justify-start gap-1 rounded-md p-1 text-center text-xs font-medium hover:bg-brand-tint"}>
            <span className="grid size-10 place-items-center rounded-full bg-brand-tint text-brand-dark lg:size-12"><Icon name={icon} /></span>
            {label === "Gratis Ongkir" ? <><span className="lg:hidden">Ongkir</span><span className="hidden lg:inline">{label}</span></> : label}
          </Link>
        ))}
      </nav>
    </>
  );
}
