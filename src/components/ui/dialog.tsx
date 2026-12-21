"use client";

import { useId, useRef, type ReactNode } from "react";
import { Button } from "./controls";
import { Icon } from "./icon";

export function Dialog({ title, trigger, triggerClassName, children }: {
  title: string; trigger: ReactNode; triggerClassName?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  return <>
    <button type="button" className={triggerClassName} onClick={() => ref.current?.showModal()}>{trigger}</button>
    <dialog ref={ref} aria-labelledby={id}
      className="m-auto w-[min(100%-2rem,30rem)] rounded-card border border-border bg-card p-6 text-foreground shadow-card backdrop:bg-foreground/40"
      onClick={(event) => { if (event.target === event.currentTarget) ref.current?.close(); }}>
      <div className="flex items-start justify-between gap-2">
        <h2 id={id} className="font-heading text-section font-bold">{title}</h2>
        <Button variant="ghost" className="size-11 shrink-0 p-0" aria-label="Tutup" onClick={() => ref.current?.close()}><Icon name="close" /></Button>
      </div>
      {children}
    </dialog>
  </>;
}
