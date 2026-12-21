"use client";

import { useState } from "react";

export function OtpField() {
  const [code, setCode] = useState("");
  return <label className="relative block">
    <span className="sr-only">Kode OTP</span>
    <input name="otp" value={code} onChange={(event) => setCode(event.currentTarget.value.replace(/[^0-9]/g, "").slice(0, 6))}
      inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required
      className="peer absolute inset-0 min-h-12 w-full rounded-md bg-transparent text-transparent caret-transparent" />
    <span aria-hidden="true" className="pointer-events-none grid grid-cols-6 gap-2">
      {Array.from({ length: 6 }, (_, index) => <span key={index}
        className="grid min-h-12 min-w-0 place-items-center rounded-md border border-brand-dark bg-brand-tint/45 font-heading text-section font-bold tabular-nums">{code[index]}</span>)}
    </span>
  </label>;
}
