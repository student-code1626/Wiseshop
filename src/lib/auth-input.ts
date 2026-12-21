import { z } from "zod";

export const emailInput = z.email().max(254);
export const nameInput = z.string().trim().min(1).max(100);
export const otpInput = z.string().regex(/^\d{6}$/);
export const passwordInput = z.string().min(8).max(128);
