import { z } from "zod";

export const slugInput = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180);
export const searchTerm = z.string().trim().max(100);
export const pageInput = z.coerce.number().int().min(1).max(1000).catch(1);
export const sortInput = z.enum(["terbaru", "termurah", "termahal", "terlaris", "rating"]).catch("terbaru");
export const moneyInput = z.string().trim().regex(/^\d{1,10}$/).transform(Number).pipe(z.number().max(4_294_967_295));
export const numericSpec = z.string().trim().regex(/^\d{1,10}(?:[.,]\d{1,4})?$/)
  .transform((value) => Number(value.replace(",", ".")));
export type CatalogQuery = Record<string, string | string[] | undefined>;
