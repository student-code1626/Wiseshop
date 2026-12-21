import { desc, inArray } from "drizzle-orm";
import { z } from "zod";
import { AdminSection } from "@/components/dashboard/admin-section";
import { getDb } from "@/db";
import { aiConversations, aiMessages } from "@/db/schema";
import { requireRole } from "@/lib/access";

const question = z.object({ text: z.string().max(800) });
const result = z.object({ tool: z.string(), found: z.number().int().min(0) });

export default function WiseAiAdminPage() {
  return <AdminSection title="Log WiseAI"><ConversationLog /></AdminSection>;
}

async function ConversationLog() {
  await requireRole("admin");
  const db = getDb();
  const conversations = await db.select().from(aiConversations).orderBy(desc(aiConversations.updatedAt)).limit(20);
  const messages = await db.select().from(aiMessages).where(inArray(aiMessages.role, ["user", "tool"]))
    .orderBy(desc(aiMessages.id)).limit(1000);
  const counts = new Map<string, { text: string; count: number }>();
  const misses = [];
  for (const row of messages) {
    if (row.role === "user") {
      const parsed = question.safeParse(row.content);
      if (parsed.success) {
        const text = parsed.data.text.trim();
        const key = text.toLowerCase();
        counts.set(key, { text, count: (counts.get(key)?.count ?? 0) + 1 });
      }
    } else {
      const parsed = result.safeParse(row.content);
      if (parsed.success && parsed.data.tool === "searchProducts" && parsed.data.found === 0) misses.push(row);
    }
  }
  const popular = [...counts.values()].sort((first, second) => second.count - first.count).slice(0, 8);
  return <div className="grid gap-4">
    <section className="grid gap-2 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Pertanyaan Populer</h2>
      {!popular.length && <p>Belum ada pertanyaan.</p>}
      {popular.map(({ text, count }) => <p key={text} className="wrap-anywhere text-sm">{text} · {count} kali</p>)}
    </section>
    <section className="grid gap-2 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Pencarian Tanpa Hasil</h2>
      <p>{misses.length} dari 1.000 pesan pertanyaan dan hasil tool terbaru.</p>
    </section>
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-heading text-section font-bold">Percakapan Terbaru</h2>
      {!conversations.length && <p>Belum ada percakapan.</p>}
      {conversations.map((entry) => <details key={entry.id} className="border-t border-border pt-2">
        <summary className="cursor-pointer font-bold">{entry.title ?? "Percakapan"} · #{entry.id}</summary>
        {messages.filter((row) => row.conversationId === entry.id && row.role === "user").reverse().map((row) => {
          const parsed = question.safeParse(row.content);
          return parsed.success ? <p key={row.id} className="wrap-anywhere pt-2 text-sm">{parsed.data.text}</p> : null;
        })}
      </details>)}
    </section>
  </div>;
}
