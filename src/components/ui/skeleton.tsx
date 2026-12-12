import type { ReactNode } from "react";

export function Skeleton({ className = "", accent = false }: { className?: string; accent?: boolean }) {
  return <div aria-hidden="true" className={`animate-pulse motion-reduce:animate-none ${accent ? "bg-[#C6D8FF]/25" : "bg-[#0E0E0E]/8"} ${className}`} />;
}

export function LoadingRegion({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return <div role="status" aria-busy="true" className={className}><span className="sr-only">{label}…</span><div aria-hidden="true" className="contents">{children}</div></div>;
}

export function SkeletonLines() {
  return <div className="space-y-3"><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-4/5" /><Skeleton className="h-3 w-3/5" /></div>;
}
