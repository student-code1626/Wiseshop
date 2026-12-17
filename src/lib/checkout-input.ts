import { z } from "zod";

export const checkoutId = z.coerce.number().int().min(1).max(4_294_967_295);
export const cartQuantity = z.coerce.number().int().min(1).max(99);

export const addressInput = z.object({
  label: z.string().trim().min(1).max(80),
  recipient: z.string().trim().min(1).max(160),
  phone: z.string().trim().regex(/^\+?[\d ()-]{8,23}$/),
  region: z.string().trim().max(20),
  streetAddress: z.string().trim().min(1).max(500),
  isDefault: z.boolean(),
});
