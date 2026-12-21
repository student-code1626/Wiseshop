import Link from "next/link";
import { Suspense } from "react";
import { WiseChat } from "@/components/storefront/wise-chat";
import { Button, Input } from "@/components/ui/controls";
import { requireUser } from "@/lib/access";
import { checkoutId } from "@/lib/checkout-input";
import { wiseQuestion } from "@/lib/wise-ai";
import { wiseHistory } from "@/server/wise-history";
import { removeConversation } from "./actions";

type Props = { searchParams: Promise<{ percakapan?: string; q?: string; riwayat?: string; halaman?: string }> };

function historyLink(search: string, page: number, id?: number) {
  const params = new URLSearchParams();
  if (search) params.set("riwayat", search);
  if (page > 1) params.set("halaman", String(page));
  if (id) params.set("percakapan", String(id));
  return params.size ? `/wiseai?${params}` : "/wiseai";
}

export default function WiseAiPage(props: Props) {
  return <Suspense fallback={<p className="p-4" role="status">Memuat WiseAI…</p>}><WiseAiContent {...props} /></Suspense>;
}

async function WiseAiContent({ searchParams }: Props) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const id = checkoutId.safeParse(params.percakapan);
  const question = wiseQuestion.safeParse(params.q);
  const search = typeof params.riwayat === "string" ? params.riwayat.trim().slice(0, 100) : "";
  const page = Math.min(checkoutId.safeParse(params.halaman).data ?? 1, 10_000);
  const { conversations, messages, conversationId, hasNext } = await wiseHistory(user.id, id.data, search, page);
  return <section className="mx-auto grid max-w-6xl gap-4 pt-4">
    <h1 className="font-heading text-headline font-extrabold">WiseAI</h1>
    <div className="grid gap-4 xl:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="grid content-start gap-2 rounded-card border border-border bg-card p-4">
        <Link className="font-bold text-brand-dark" href="/wiseai">Percakapan Baru</Link>
        <form action="/wiseai" className="grid gap-1">
          <Input name="riwayat" type="search" aria-label="Cari riwayat WiseAI" placeholder="Cari riwayat" maxLength={100} defaultValue={search} />
          <Button type="submit" variant="outline">Cari</Button>
        </form>
        {!conversations.length && <p className="text-sm text-muted-foreground">{search ? "Tidak ada percakapan yang cocok." : "Belum ada percakapan."}</p>}
        {conversations.map(({ id, title }) => <Link key={id} className="rounded-md p-2 text-sm wrap-anywhere hover:bg-brand-tint aria-[current=page]:bg-brand-tint"
          aria-current={id === conversationId ? "page" : undefined} href={historyLink(search, page, id)}>
          {title || "Percakapan WiseAI"}
        </Link>)}
        <div className="flex flex-wrap gap-2 text-sm font-semibold text-brand-dark">
          {page > 1 && <Link href={historyLink(search, page - 1, conversationId)}>Sebelumnya</Link>}
          {hasNext && page < 10_000 && <Link href={historyLink(search, page + 1, conversationId)}>Berikutnya</Link>}
        </div>
      </aside>
      <div className="min-w-0 rounded-card border border-border bg-card p-4">
        <WiseChat key={`${conversationId ?? "new"}:${question.data ?? ""}`} conversationId={conversationId} initialMessages={messages} initialQuestion={question.data} />
        {conversationId && <details className="mt-4 border-t border-border pt-3">
          <summary className="cursor-pointer text-sm font-semibold text-destructive">Hapus percakapan</summary>
          <form action={removeConversation.bind(null, conversationId)} className="mt-2">
            <Button type="submit" variant="outline">Konfirmasi Hapus</Button>
          </form>
        </details>}
      </div>
    </div>
  </section>;
}
