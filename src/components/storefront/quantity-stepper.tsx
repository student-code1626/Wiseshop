"use client";

import { Button } from "@/components/ui/controls";

export function QuantityStepper({ quantity, max, name, disabled = false, onChange }: {
  quantity: number;
  max: number;
  name: string;
  disabled?: boolean;
  onChange: (quantity: number) => void;
}) {
  return <div className="inline-flex items-center rounded-md border border-border bg-card" role="group" aria-label={"Jumlah " + name}>
    <Button variant="ghost" className="size-11 px-0" disabled={disabled || quantity <= 1 || max < 1}
      aria-label={"Kurangi jumlah " + name} onClick={() => onChange(Math.max(1, Math.min(quantity - 1, max)))}>−</Button>
    <span className="min-w-9 px-1 text-center text-sm font-medium tabular-nums" aria-live="polite">{quantity}</span>
    <Button variant="ghost" className="size-11 px-0" disabled={disabled || quantity >= max}
      aria-label={"Tambah jumlah " + name} onClick={() => onChange(Math.min(max, quantity + 1))}>+</Button>
  </div>;
}
