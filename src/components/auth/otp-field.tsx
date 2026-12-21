"use client";

import { useState } from "react";

export function OtpField({ code, setCode }: { code: string; setCode: (code: string) => void }) {
  const [cursor, setCursor] = useState<number | null>(null);
  const active = Math.min(cursor ?? code.length, code.length, 5);
  return <label className="group relative block">
    <span className="sr-only">Kode OTP</span>
    <input name="otp" value={code} onChange={(event) => {
      const digits = event.currentTarget.value.replace(/[^0-9]/g, "").slice(0, 6);
      setCode(digits);
      setCursor(event.currentTarget.selectionStart);
    }}
      onSelect={(event) => setCursor(event.currentTarget.selectionStart)}
      onBlur={() => setCursor(null)}
      inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required
      className="peer absolute inset-0 min-h-12 w-full rounded-md border-0 bg-transparent text-transparent caret-transparent outline-none focus-visible:outline-none" />
    <span aria-hidden="true" className="pointer-events-none grid grid-cols-6 gap-2">
      {Array.from({ length: 6 }, (_, index) => <span key={index}
        className={"grid min-h-12 min-w-0 place-items-center rounded-md border border-brand-dark bg-brand-tint/45 font-heading text-section font-bold tabular-nums" +
          (index === active ? " group-focus-within:ring-2 group-focus-within:ring-inset group-focus-within:ring-brand-dark" : "")}>{code[index]}</span>)}
    </span>
  </label>;
}
