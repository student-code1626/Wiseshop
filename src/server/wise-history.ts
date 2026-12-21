import { and, count, desc, eq, gte, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { addresses, aiConversations, aiMessages, user } from "@/db/schema";
import { wiseMessage } from "@/lib/wise-ai";

export async function redactWiseQuestion(userId: string, raw: string) {
  const db = getDb();
  const [[account], privateAddresses] = await Promise.all([
    db.select({ email: user.email }).from(user).where(eq(user.id, userId)),
    db.select({ street: addresses.streetAddress, phone: addresses.phone }).from(addresses).where(eq(addresses.userId, userId)),
  ]);
  const exact = [account?.email, ...privateAddresses.flatMap((address) => [address.phone, address.street])];
  let text = raw;
  for (const value of exact) {
    if (value && value.trim().length >= 4) {
      const literal = [...value.trim()].map((character) => /^[a-z0-9 ]$/i.test(character)
        ? character : "\\u{" + character.codePointAt(0)?.toString(16) + "}").join("");
      text = text.replace(new RegExp(literal, "giu"), "[disamarkan]");
    }
  }
  return text
    .replace(/\b[^\s@]+@[^\s@]+\.[^\s@]+/gi, "[email disamarkan]")
    .replace(/(?:\+62|\b0)\s*(?:\d[ ()-]*){8,14}\d\b/g, "[nomor disamarkan]")
    .replace(/\b(?:alamat(?: saya)?\s*[:=]|(?:jalan|jl\.|gang|gg\.)\s+)[^.;\n]+/gi, "[alamat disamarkan]");
}

export async function wiseHistory(userId: string, conversationId?: number, search = "", page = 1) {
  const db = getDb();
  const owned = and(eq(aiConversations.userId, userId), isNull(aiConversations.deletedAt));
  const filter = search ? or(
    sql`locate(${search}, ${aiConversations.title}) > 0`,
    sql`exists (select 1 from ${aiMessages} where ${aiMessages.conversationId} = ${aiConversations.id}
      and ${aiMessages.role} in ('user', 'assistant') and locate(${search}, json_unquote(json_extract(${aiMessages.content}, '$.text'))) > 0)`,
  ) : undefined;
  const rows = await db.select().from(aiConversations).where(and(owned, filter))
    .orderBy(desc(aiConversations.updatedAt), desc(aiConversations.id)).limit(21).offset((page - 1) * 20);
  const listing = { conversations: rows.slice(0, 20), hasNext: rows.length > 20 };
  if (!conversationId) return { ...listing, messages: [], conversationId: undefined };
  const [selected] = await db.select({ id: aiConversations.id }).from(aiConversations)
    .where(and(owned, eq(aiConversations.id, conversationId)));
  if (!selected) return { ...listing, messages: [], conversationId: undefined };
  const selectedMessages = await db.select().from(aiMessages).where(and(eq(aiMessages.conversationId, selected.id),
    inArray(aiMessages.role, ["user", "assistant"]))).orderBy(desc(aiMessages.id)).limit(30);
  const messages = selectedMessages.reverse().flatMap(({ role, content }) => {
    const parsed = wiseMessage.safeParse(content);
    return role !== "tool" && parsed.success ? [{ role, ...parsed.data }] : [];
  });
  return { ...listing, messages, conversationId: selected.id };
}

export function deleteWiseConversation(userId: string, conversationId: number) {
  return getDb().transaction(async (tx) => {
    const key = and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, userId), isNull(aiConversations.deletedAt));
    const [conversation] = await tx.select({ id: aiConversations.id }).from(aiConversations).where(key).for("update");
    if (!conversation) return false;
    await tx.update(aiConversations).set({ title: null, deletedAt: new Date() }).where(key);
    // Keep only recent usage timestamps so deleting history cannot reset the rate limit.
    const messages = eq(aiMessages.conversationId, conversationId);
    await tx.delete(aiMessages).where(and(messages, or(
      ne(aiMessages.role, "user"), lt(aiMessages.createdAt, new Date(Date.now() - 60_000)),
    )));
    await tx.update(aiMessages).set({ content: {} }).where(messages);
    return true;
  });
}

export function recordWiseQuestion(userId: string, text: string, conversationId?: number) {
  return getDb().transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
    const cutoff = new Date(Date.now() - 60_000);
    await tx.delete(aiConversations).where(and(eq(aiConversations.userId, userId), lt(aiConversations.deletedAt, cutoff)));
    const [usage] = await tx.select({ total: count() }).from(aiMessages)
      .innerJoin(aiConversations, eq(aiMessages.conversationId, aiConversations.id)).where(and(
        eq(aiConversations.userId, userId), eq(aiMessages.role, "user"),
        gte(aiMessages.createdAt, cutoff),
      ));
    if (usage.total >= 5) return { status: 429 as const };
    let id = conversationId;
    if (id) {
      const [found] = await tx.select({ id: aiConversations.id }).from(aiConversations)
        .where(and(eq(aiConversations.id, id), eq(aiConversations.userId, userId), isNull(aiConversations.deletedAt))).for("update");
      if (!found) return { status: 404 as const };
      await tx.update(aiConversations).set({ updatedAt: new Date() }).where(eq(aiConversations.id, id));
    } else {
      const [created] = await tx.insert(aiConversations).values({ userId, title: text.slice(0, 120) }).$returningId();
      id = created.id;
    }
    await tx.insert(aiMessages).values({ conversationId: id, role: "user", content: { text } });
    return { status: 200 as const, id };
  }, { isolationLevel: "read committed" });
}
