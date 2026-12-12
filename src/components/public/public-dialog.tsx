"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function PublicDialog({ title, onClose, children }: {
  title: string; onClose: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="public-dialog-title" onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto overscroll-contain border border-[#0E0E0E] bg-[#F4F3EF] p-5 text-[#0E0E0E] backdrop:bg-black/50 sm:p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <h2 id="public-dialog-title" className="min-w-0 font-display text-3xl uppercase [overflow-wrap:anywhere]">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Fermer la fenêtre" autoFocus
          className="flex size-11 shrink-0 touch-manipulation items-center justify-center border border-[#0E0E0E] active:bg-[#C6D8FF] focus-visible:outline-2 focus-visible:outline-offset-2">
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-4 pb-[env(safe-area-inset-bottom)] text-base leading-relaxed [overflow-wrap:anywhere]">{children}</div>
    </dialog>
  );
}
