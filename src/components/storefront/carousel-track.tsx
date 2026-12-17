"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";

export function CarouselTrack({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const sync = () => setEdges({
      start: element.scrollLeft <= 1,
      end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
    });
    const resize = new ResizeObserver(sync);
    resize.observe(element);
    element.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => { resize.disconnect(); element.removeEventListener("scroll", sync); };
  }, []);

  function slide(direction: number) {
    const element = track.current;
    if (!element || !element.children[1]) return;
    const step = element.children[1].getBoundingClientRect().left - element.children[0].getBoundingClientRect().left;
    element.scrollBy({ left: direction * step, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return <div className="grid min-w-0 gap-2">
    <div className="flex justify-end gap-2">
      <Button variant="outline" className="size-11 px-0" aria-label={`${label} sebelumnya`} aria-controls={id}
        disabled={edges.start} onClick={() => slide(-1)}><Icon name="chevron_left" /></Button>
      <Button variant="outline" className="size-11 px-0" aria-label={`${label} berikutnya`} aria-controls={id}
        disabled={edges.end} onClick={() => slide(1)}><Icon name="chevron_right" /></Button>
    </div>
    <div id={id} ref={track} aria-label={label} tabIndex={0} role="region"
      className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3">
      {children}
    </div>
  </div>;
}
