"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function PaymentCountdown({ expiresAt, checking = false }: { expiresAt: number; checking?: boolean }) {
  const router = useRouter();
  const [seconds, setSeconds] = useState<number>();

  useEffect(() => {
    if (checking) {
      const retry = window.setInterval(() => router.refresh(), 15_000);
      return () => window.clearInterval(retry);
    }
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
        router.refresh();
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [checking, expiresAt, router]);

  const display = checking ? "00:00:00" : seconds === undefined ? "—" : [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((value) => String(value).padStart(2, "0")).join(":");
  return <p className="flex items-center justify-between rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
    {checking || seconds === 0 ? "Batas bayar telah lewat" : "Sisa waktu pembayaran"}
    <strong role="timer" className="tabular-nums">{display}</strong>
  </p>;
}
