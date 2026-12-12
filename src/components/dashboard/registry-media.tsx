"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Building2 } from "lucide-react";
import { getRegistryMedia } from "@/server/actions/registry-media";

export function useRegistryMedia(entityType: "community" | "report" | "convention", entityId: string, keys: (string | null)[]) {
  const [media, setMedia] = useState<{ cover: string | null; logo: string | null; document: string | null; error?: string }>({ cover: null, logo: null, document: null });
  const signature = keys.join("|");
  useEffect(() => {
    if (!signature || !entityId) return;
    let active = true;
    async function refresh() {
      try {
        const response = await getRegistryMedia({ entityType, entityId });
        if (active) setMedia(response.ok ? response.data : { cover: null, logo: null, document: null, error: response.error.message });
      } catch { if (active) setMedia({ cover: null, logo: null, document: null, error: "Médias indisponibles. Fermez puis rouvrez cette fiche pour réessayer." }); }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 45 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [entityType, entityId, signature]);
  return signature ? media : { cover: null, logo: null, document: null };
}

export function RegistryVisual({ url, title, logo = false }: { url: string | null; title: string; logo?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return <div className={`${logo ? "size-20" : "aspect-[2/1] w-full"} overflow-hidden bg-[#1E4D6B] text-[#F4F3EF]`}>
    {url && failedUrl !== url ? <Image unoptimized src={url} width={640} height={320} alt={logo ? `Logo de ${title}` : `Illustration de ${title}`} onError={() => setFailedUrl(url)} className={`h-full w-full ${logo ? "object-contain bg-white" : "object-cover"}`} />
      : <div className="flex h-full flex-col justify-between gap-3 p-4"><Building2 aria-hidden="true" size={24} />{!logo && <p className="font-display text-2xl text-[#C6D8FF]">{title}</p>}</div>}
  </div>;
}
