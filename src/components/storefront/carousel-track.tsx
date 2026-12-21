"use client";

import { Children, useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

const desktopQuery = "(min-width: 64rem)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const cardsPerSlide = 5;

function subscribeToMedia(callback: () => void) {
  const queries = [matchMedia(desktopQuery), matchMedia(reducedMotionQuery)];
  for (const query of queries) query.addEventListener("change", callback);
  return () => {
    for (const query of queries) query.removeEventListener("change", callback);
  };
}

export function CarouselTrack({ label, interval, children }: { label: string; interval: number; children: ReactNode }) {
  const id = useId();
  const desktop = useSyncExternalStore(subscribeToMedia, () => matchMedia(desktopQuery).matches, () => false);
  const reducedMotion = useSyncExternalStore(subscribeToMedia, () => matchMedia(reducedMotionQuery).matches, () => false);
  const [slide, setSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const cards = Children.toArray(children);
  const count = Math.ceil(cards.length / cardsPerSlide);
  const current = slide % count;
  const hasControls = count > 1;

  useEffect(() => {
    if (!desktop || reducedMotion || hovered || focused || !hasControls) return;
    const timer = window.setTimeout(() => setSlide((current + 1) % count), interval);
    return () => window.clearTimeout(timer);
  }, [count, current, desktop, focused, hasControls, hovered, interval, reducedMotion]);

  return <div aria-label={label} role="region" className="grid min-w-0 gap-2"
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    }}>
    <div className="relative min-w-0">
      {hasControls && [-1, 1].map((direction) => <button key={direction} type="button" aria-controls={id}
        aria-label={direction < 0 ? `${label} sebelumnya` : `${label} berikutnya`}
        onClick={() => setSlide((current + direction + count) % count)}
        className={"absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full border border-border bg-card shadow-md transition-colors hover:border-brand-dark hover:text-brand-dark lg:grid "
          + (direction < 0 ? "-left-5" : "-right-5")}>
        <Icon name={direction < 0 ? "chevron_left" : "chevron_right"} />
      </button>)}
      <div id={id} className="lg:overflow-clip">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:flex lg:gap-0 motion-safe:lg:transition-transform lg:duration-500 lg:ease-out"
          style={{ transform: desktop ? `translateX(-${current * 100}%)` : undefined }}>
          {Array.from({ length: count }, (_, index) => <div key={index} inert={desktop && index !== current}
            className="contents lg:grid lg:w-full lg:shrink-0 lg:grid-cols-5 lg:gap-3">
            {cards.slice(index * cardsPerSlide, (index + 1) * cardsPerSlide)}
          </div>)}
        </div>
      </div>
    </div>
    {hasControls && <div className="hidden justify-center gap-1 lg:flex" aria-label="Indikator slide">
      {Array.from({ length: count }, (_, index) => <button key={index} type="button" aria-controls={id}
        aria-label={`Tampilkan slide ${index + 1} dari ${count}`} aria-current={index === current ? "true" : undefined}
        onClick={() => setSlide(index)} className="grid h-8 min-w-7 place-items-center rounded-full px-1">
        <span className={"h-2 rounded-full transition-all motion-reduce:transition-none "
          + (index === current ? "w-6 bg-brand-dark" : "w-2 bg-border")} />
      </button>)}
    </div>}
  </div>;
}
