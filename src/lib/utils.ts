import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

const rupiah = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return `Rp${rupiah.format(amount)}`;
}

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
