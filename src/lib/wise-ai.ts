import { z } from "zod";
import { checkoutId } from "./checkout-input";

export const wiseQuestion = z.string().trim().min(2).max(800);
export const wiseRequest = z.object({ text: wiseQuestion, conversationId: checkoutId.optional() });
export const wiseCard = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/), title: z.string(), price: z.number(), stock: z.number(),
  variantId: z.number().int().optional(),
  specs: z.array(z.object({ label: z.string(), value: z.string() })),
});
export const wiseCards = z.array(wiseCard);
export type WiseCard = z.infer<typeof wiseCard>;

export const wiseMessage = z.object({
  text: z.string(), products: wiseCards.optional(), compare: z.boolean().optional(),
});
export type WiseMessage = z.infer<typeof wiseMessage> & { role: "user" | "assistant" };

export const wiseEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("conversation"), id: checkoutId }),
  z.object({ type: z.literal("message"), message: wiseMessage }),
  z.object({ type: z.literal("error"), text: z.string() }),
]);
export type WiseEvent = z.infer<typeof wiseEvent>;

export const wiseSuggestions = [
  "Laptop IPS RAM 16 GB di bawah Rp15 juta",
  "HP untuk foto di bawah Rp5 juta",
  "Novel fantasi",
  "Jam tangan pria di bawah Rp2 juta",
];
