"use client";

import { useEffect } from "react";

const panelHashes = ["#pengaturan", "#foto-profil", "#member", "#notifikasi"];

export function AccountPanelLinks() {
  useEffect(() => {
    function reveal(hash: string, scroll: boolean) {
      if (!panelHashes.includes(hash)) return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      const panel = target.closest("details");
      if (!panel || panel.open) return;
      panel.open = true;
      if (scroll) target.scrollIntoView();
    }

    const revealCurrent = () => reveal(location.hash, true);
    function revealLink(event: MouseEvent) {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (link?.origin === location.origin && link.pathname === location.pathname) reveal(link.hash, false);
    }

    revealCurrent();
    window.addEventListener("hashchange", revealCurrent);
    document.addEventListener("click", revealLink, true);
    return () => {
      window.removeEventListener("hashchange", revealCurrent);
      document.removeEventListener("click", revealLink, true);
    };
  }, []);
  return null;
}
