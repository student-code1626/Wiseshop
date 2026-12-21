"use client";

import { useEffect, useState } from "react";
import { Button } from "./controls";
import { Icon } from "./icon";

export function Toast({ message, failed = false }: { message: string; failed?: boolean }) {
  return <div role="status" aria-live="polite" className={message
    ? "fixed right-4 bottom-20 z-50 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-card border border-border bg-card px-4 py-3 text-sm shadow-card lg:bottom-4"
    : "sr-only"}>
    {message && <><Icon name={failed ? "error" : "check_circle"} className={failed ? "text-destructive" : "text-success"} />{message}</>}
  </div>;
}

export function CopyCode({ code, label = "Salin kode" }: { code: string; label?: string }) {
  const [status, setStatus] = useState<"ready" | "copied" | "failed">("ready");

  useEffect(() => {
    if (status === "ready") return;
    const timer = window.setTimeout(() => setStatus("ready"), 4500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return <>
    <Button variant="outline" aria-label={label} className="shrink-0" onClick={copy}>{status === "copied" ? "Tersalin" : "Salin"}</Button>
    <Toast message={status === "copied" ? "Kode " + code + " disalin." : status === "failed" ? "Salin kode " + code + " secara manual." : ""} failed={status === "failed"} />
  </>;
}
