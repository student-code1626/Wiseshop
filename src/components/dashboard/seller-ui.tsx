import { ArrowLeft, CheckCircle2, CircleAlert, Clock3 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, buttonClass } from "@/components/ui/controls";
import { cn } from "@/lib/utils";

const shopStates = {
  approved: { label: "Toko aktif", tone: "success" },
  pending: { label: "Menunggu verifikasi", tone: "warning" },
  rejected: { label: "Pendaftaran ditolak", tone: "promo" },
  suspended: { label: "Toko ditangguhkan", tone: "promo" },
} as const;

export function ShopStatus({ status }: { status: keyof typeof shopStates }) {
  const { label, tone } = shopStates[status];
  return <Badge tone={tone} className="rounded-full px-2.5 py-1.5">{label}</Badge>;
}

export function SellerPageHeader({ title, description, action, back }: {
  title: string; description?: string; action?: ReactNode; back?: { href: string; label: string };
}) {
  return <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0 space-y-2">
      {back && <Link href={back.href} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-dark hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" />{back.label}
      </Link>}
      <h1 className="font-heading text-display-mobile font-extrabold tracking-tight wrap-anywhere md:text-[2rem]">{title}</h1>
      {description && <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
    </div>
    {action}
  </header>;
}

export function SellerNotice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "error" }) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? CircleAlert : Clock3;
  return <div role={tone === "error" ? "alert" : "status"}
    className={cn("flex min-w-0 items-start gap-3 rounded-card border p-4 text-sm leading-5 wrap-anywhere",
      tone === "error" ? "border-destructive/20 bg-destructive-soft text-destructive"
        : tone === "success" ? "border-success/20 bg-success-soft text-success"
          : "border-brand-dark/15 bg-brand-tint text-brand-dark")}>
    <Icon aria-hidden="true" className="size-[18px] shrink-0" /><div>{children}</div>
  </div>;
}

export function SellerFilters({ items }: {
  items: { href: string; label: string; selected: boolean; total?: number }[];
}) {
  return <nav aria-label="Filter status" className="flex min-w-0 gap-1 overflow-x-auto border-b border-border px-3">
    {items.map(({ href, label, selected, total }) => <Link key={href} href={href} prefetch={false}
      aria-current={selected ? "page" : undefined}
      className={cn("inline-flex min-h-12 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-semibold",
        selected ? "border-brand-dark text-brand-dark" : "border-transparent text-muted-foreground hover:text-foreground")}>
      {label}{total !== undefined && <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">{total}</span>}
    </Link>)}
  </nav>;
}

export function SellerUnavailable({ status }: { status?: keyof typeof shopStates }) {
  return <SellerNotice>
    <p>{status ? "Pengelolaan toko tersedia setelah toko aktif." : "Akun ini belum memiliki toko."}</p>
    <Link href="/penjual/daftar" className={buttonClass("ghost", "px-0")}>{status ? "Lihat status toko" : "Daftarkan toko"}</Link>
  </SellerNotice>;
}
