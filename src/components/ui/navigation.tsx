import Link from "next/link";
import { Fragment } from "react";
import { buttonClass } from "./controls";
import { Icon } from "./icon";

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return <nav aria-label="Jejak navigasi" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
    {items.map(({ label, href }, index) => <Fragment key={label}>
      {index > 0 && <span aria-hidden="true">/</span>}
      {href ? <Link className="hover:underline" href={href}>{label}</Link> : <span aria-current="page">{label}</span>}
    </Fragment>)}
  </nav>;
}

export function Pagination({ current, hasNext, hrefFor }: { current: number; hasNext: boolean; hrefFor: (page: number) => string }) {
  return <nav aria-label="Halaman hasil" className="flex flex-wrap items-center justify-center gap-2">
    {current > 1 && <Link href={hrefFor(current - 1)} className={buttonClass("outline", "px-2")} aria-label="Halaman sebelumnya"><Icon name="chevron_left" /></Link>}
    <span aria-current="page" className="px-2 text-sm">Halaman {current}</span>
    {hasNext && <Link href={hrefFor(current + 1)} className={buttonClass("outline", "px-2")} aria-label="Halaman berikutnya"><Icon name="chevron_right" /></Link>}
  </nav>;
}
