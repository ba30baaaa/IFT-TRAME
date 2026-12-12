"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { getEventMedia } from "@/server/actions/event-media";

export function useEventMedia(id: string, cover: string | null, flyer: string | null) {
  const [media, setMedia] = useState<{ cover: string | null; flyer: string | null }>({ cover: null, flyer: null });
  useEffect(() => {
    let active = true;
    async function refresh() {
      try { const response = await getEventMedia(id); if (active && response.ok) setMedia(response.data); } catch { /* Le visuel éditorial reste disponible hors connexion. */ }
    }
    if (cover || flyer) void refresh();
    const timer = window.setInterval(() => { if (cover || flyer) void refresh(); }, 45 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [id, cover, flyer]);
  return media;
}

export function EventVisual({ url, community, banner }: { url: string | null; community: string; banner?: string }) {
  const [failed, setFailed] = useState(false);
  return <div className="relative aspect-video overflow-hidden rounded-xl bg-[#1E4D6B] text-[#F4F3EF]">
    {url && failed !== true ? <Image unoptimized key={url} src={url} width={640} height={360} onError={() => setFailed(true)} alt={`Visuel de l’événement · ${community}`} className="h-full w-full object-cover" /> : <div className="flex h-full flex-col justify-between p-5"><span className="font-mono-ui text-xs uppercase tracking-wider">Institut français du Togo</span><p className="font-display text-2xl text-[#C6D8FF]">{community}</p><span className="text-xs">Un visuel donnera vie à cette rencontre</span></div>}
    {banner && <p className="absolute inset-x-0 bottom-0 bg-[#0E0E0E]/80 px-4 py-2 text-sm text-[#F4F3EF]">{banner}</p>}
  </div>;
}

export const eventTime = (date: Date | string) => new Date(date).toLocaleTimeString("fr-TG", { timeZone: "Africa/Lome", hour: "2-digit", minute: "2-digit" });
export const eventDay = (date: Date | string) => new Date(date).toLocaleDateString("fr-CA", { timeZone: "Africa/Lome" });
