"use client";

import Script from "next/script";
import { useState, useTransition } from "react";
import { refreshPayment, startPayment } from "@/app/(storefront)/pesanan/actions";
import { Button } from "@/components/ui/controls";

type SnapWindow = Window & {
  snap?: { pay: (token: string, callbacks: {
    onSuccess: () => void;
    onPending: () => void;
    onError: () => void;
    onClose: () => void;
  }) => void };
};

export function PaymentButton({ orderId, clientKey, snapHost }: { orderId: number; clientKey: string; snapHost: string }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  function pay() {
    setFailed(false);
    start(async () => {
      const token = await startPayment(orderId);
      const snap = (window as SnapWindow).snap;
      if (!token || !snap) {
        setFailed(true);
        return;
      }
      const refresh = () => start(async () => { await refreshPayment(orderId); });
      snap.pay(token, { onSuccess: refresh, onPending: refresh, onClose: refresh, onError: () => setFailed(true) });
    });
  }

  return <div className="grid justify-items-start gap-2">
    <Script src={snapHost + "/snap/snap.js"} data-client-key={clientKey}
      onReady={() => setReady(true)} onError={() => setFailed(true)} />
    <Button type="button" onClick={pay} disabled={!ready || pending}>{pending || (!ready && !failed) ? "Memuat Midtrans…" : "Pilih Kanal di Midtrans"}</Button>
    {failed && <p role="alert" className="text-promo">Pembayaran belum dapat dibuka. Periksa status atau coba lagi.</p>}
  </div>;
}
