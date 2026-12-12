"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { z } from "zod";
import { permittedUploadType, uploadFileSchema, type UploadContext } from "@/lib/validations/uploads";

const responseSchema = z.object({ key: z.string(), url: z.url() });
export function RegistryUpload({ label, context, value, initialUrl, onChange, onBusy }: { label: string; context: UploadContext; value: string | null; initialUrl?: string | null; onChange: (key: string | null) => void; onBusy: (busy: boolean) => void }) {
  const [preview, setPreview] = useState<string | null>(null), [progress, setProgress] = useState<number | null>(null), [error, setError] = useState("");
  const request = useRef<XMLHttpRequest | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const pdfOnly = context.entityType === "convention";
  const imageOnly = context.usage === "cover" || context.usage === "logo";
  function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!uploadFileSchema.safeParse(file).success || !permittedUploadType(context, file.type)) { setError("Format non autorisé ou fichier supérieur à 5 Mio."); return; }
    const xhr = new XMLHttpRequest(); request.current = xhr;
    xhr.open("POST", "/api/uploads"); xhr.timeout = 120000;
    setProgress(0); onBusy(true);
    const finish = () => { setProgress(null); onBusy(false); };
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round(event.loaded / event.total * 100)); };
    xhr.onload = () => {
      try { const result = responseSchema.parse(JSON.parse(xhr.responseText)); if (xhr.status !== 201) throw new Error(); onChange(result.key); setPreview(file.type.startsWith("image/") ? result.url : null); }
      catch { setError("Envoi non confirmé. Réessayez sans quitter le formulaire."); }
      finish();
    };
    xhr.onerror = xhr.ontimeout = () => { setError("Connexion interrompue. Réessayez."); finish(); }; xhr.onabort = finish;
    const body = new FormData(); body.set("file", file); body.set("entityType", context.entityType); body.set("usage", context.usage); if (context.entityId) body.set("entityId", context.entityId); xhr.send(body);
  }
  const url = preview ?? initialUrl;
  return <div className="min-w-0 space-y-3"><label className="block text-sm">{label}<input className="dash-input mt-2 text-base" type="file" disabled={progress !== null} accept={pdfOnly ? "application/pdf" : imageOnly ? "image/jpeg,image/png,image/webp" : "application/pdf,image/jpeg,image/png,image/webp"} onChange={(event) => { upload(event.target.files?.[0]); event.target.value = ""; }} /></label>
    <p className="text-xs">{pdfOnly ? "PDF" : imageOnly ? "JPG, PNG, WebP" : "PDF, JPG, PNG, WebP"} · 5 Mio maximum</p>
    {value && url && imageOnly && <Image unoptimized src={url} width={640} height={320} alt={label} className="max-h-48 w-full object-contain" />}
    {progress !== null && <label className="block text-sm" role="status">{progress === 100 ? "Vérification…" : `Envoi : ${progress} %`}<progress value={progress} max={100} className="w-full accent-[#1E4D6B]" /></label>}
    {value && <div className="flex flex-wrap items-center gap-3"><span className="min-w-0 break-all text-xs">Fichier associé</span><button className="dash-button" type="button" disabled={progress !== null} onClick={() => { onChange(null); setPreview(null); }}>Retirer</button></div>}
    {error && <p role="alert" className="text-sm">{error}</p>}
  </div>;
}
