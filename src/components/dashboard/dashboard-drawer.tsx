"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function DashboardDrawer({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.current?.showModal(); document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; if (previous instanceof HTMLElement) previous.focus(); };
  }, []);
  return <dialog ref={dialog} aria-labelledby={id} style={wide ? { width: "min(100%, 42rem)" } : undefined} className="dashboard-ui dash-drawer" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left) onClose(); } }}>
    <header className="flex items-center justify-between gap-4 border-b border-[#0E0E0E]/15 pb-4"><h2 id={id} className="font-display text-3xl">{title}</h2><button className="dash-icon" type="button" onClick={onClose} aria-label="Fermer le tiroir"><X size={20} aria-hidden="true" /></button></header>
    <div className="py-6">{children}</div>
  </dialog>;
}
