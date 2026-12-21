"use client";

import Link from "next/link";
import { useState } from "react";
import { addCartItem } from "@/app/(storefront)/cart-actions";
import { Button, Input, buttonClass } from "@/components/ui/controls";
import { formatRupiah } from "@/lib/utils";
import { wiseEvent, wiseQuestion, wiseSuggestions, type WiseCard, type WiseMessage } from "@/lib/wise-ai";

type Props = {
  conversationId?: number;
  initialMessages?: WiseMessage[];
  initialQuestion?: string;
  compact?: boolean;
};

function ProductSpecs({ specs }: { specs: WiseCard["specs"] }) {
  return <dl className="grid gap-1 text-xs text-muted-foreground">
    {specs.map(({ label, value }, index) => <div key={index} className="flex flex-wrap justify-between gap-x-2 wrap-anywhere">
      <dt>{label}</dt><dd>{value}</dd>
    </div>)}
  </dl>;
}

export function WiseChat({ initialMessages = [], initialQuestion = "", conversationId, compact = false }: Props) {
  const [id, setId] = useState(conversationId);
  const [messages, setMessages] = useState(initialMessages);
  const [question, setQuestion] = useState(initialQuestion);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);

  async function send(text: string) {
    const input = wiseQuestion.safeParse(text);
    if (!input.success || pending) return;
    setPending(true);
    setFailure("");
    setNeedsLogin(false);
    try {
      const response = await fetch("/api/wiseai", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input.data, conversationId: id }),
      });
      if (!response.ok || !response.body) {
        const error = await response.json().catch(() => null);
        setNeedsLogin(response.status === 401);
        setFailure(typeof error?.text === "string" ? error.text : "WiseAI belum dapat menjawab. Coba lagi.");
        return;
      }
      setMessages((previous) => [...previous, { role: "user", text: input.data }]);
      setQuestion("");
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const event = wiseEvent.parse(JSON.parse(line));
            if (event.type === "conversation") setId(event.id);
            if (event.type === "error") setFailure(event.text);
            if (event.type === "message") setMessages((previous) => [...previous, { role: "assistant", ...event.message }]);
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch {
      setFailure("Koneksi WiseAI terputus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return <div className="grid min-w-0 gap-3">
    <div aria-live="polite" className={compact ? "grid max-h-80 gap-3 overflow-y-auto" : "grid gap-3"}>
      {messages.map((message, index) => <article key={index} className={message.role === "user"
        ? "ml-auto max-w-[90%] rounded-card bg-brand-dark p-3 text-card"
        : "min-w-0 rounded-card bg-brand-tint p-3"}>
        <p className="whitespace-pre-wrap wrap-anywhere text-sm"><span className="sr-only">{message.role === "user" ? "Anda: " : "WiseAI: "}</span>{message.text}</p>
        {!!message.products?.length && <div className={"mt-3 grid gap-2 " + (compact ? "" : "md:grid-cols-2")}>
          {message.products.map((product) => <section key={product.slug} className="grid gap-2 rounded-card border border-border bg-card p-3">
            <Link className="font-bold wrap-anywhere text-brand-dark" href={`/produk/${product.slug}`}>{product.title}</Link>
            <p className="text-sm"><strong>{formatRupiah(product.price)}</strong> · {product.stock ? `Stok ${product.stock}` : "Stok habis"}</p>
            {!!product.specs.length && <ProductSpecs specs={product.specs.slice(0, 4)} />}
            {product.specs.length > 4 && <details className="space-y-2 text-xs">
              <summary className="cursor-pointer font-semibold">Spesifikasi lainnya</summary>
              <ProductSpecs specs={product.specs.slice(4)} />
            </details>}
            {product.variantId && <form action={addCartItem}>
              <input type="hidden" name="slug" value={product.slug} />
              <input type="hidden" name="variantId" value={product.variantId} />
              <Button type="submit" variant="outline">Tambah ke Keranjang</Button>
            </form>}
          </section>)}
          {message.products.length > 1 && <Link className={buttonClass("outline", "justify-self-start")}
            href={"/bandingkan?" + new URLSearchParams(message.products.map(({ slug }) => ["p", slug])).toString()}>Bandingkan Produk</Link>}
        </div>}
      </article>)}
      {pending && <p role="status" className="text-sm text-muted-foreground">WiseAI sedang memeriksa katalog…</p>}
    </div>
    {!messages.length && <div className="flex flex-wrap gap-2">
      {wiseSuggestions.slice(0, compact ? 2 : undefined).map((suggestion) => <Button key={suggestion} type="button" variant="outline"
        disabled={pending} onClick={() => setQuestion(suggestion)}>{suggestion}</Button>)}
    </div>}
    {failure && <p role="alert" className="text-sm text-promo">{failure} {needsLogin && <Link href="/masuk?lanjut=%2Fwiseai" className="font-bold underline">Masuk</Link>}</p>}
    <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); void send(question); }}>
      <label className="grid min-w-0 flex-1 gap-1 text-sm">Tanya WiseAI
        <Input value={question} onChange={(event) => setQuestion(event.target.value)} minLength={2} maxLength={800}
          placeholder="Produk apa yang kamu cari?" required />
      </label>
      <Button type="submit" disabled={pending}>Kirim</Button>
    </form>
  </div>;
}
