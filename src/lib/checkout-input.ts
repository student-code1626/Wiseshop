import { z } from "zod";

export const checkoutId = z.coerce.number().int().min(1).max(4_294_967_295);
export const cartQuantity = z.coerce.number().int().min(1).max(99);

export const addressInput = z.object({
  label: z.string().trim().min(1).max(80),
  recipient: z.string().trim().min(1).max(160),
  phone: z.string().trim().regex(/^\+?[\d ()-]{8,23}$/),
  province: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  district: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().regex(/^\d{5}$/),
  streetAddress: z.string().trim().min(1).max(500),
  isDefault: z.boolean(),
});
