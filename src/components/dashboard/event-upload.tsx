"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import Image from "next/image";
import { uploadFileSchema } from "@/lib/validations/uploads";

const responseSchema = z.object({ key: z.string(), url: z.url(), fileName: z.string() });
export function EventUpload({ label, image = false, value, onChange, onBusy }: {
  label: string; image?: boolean; value: string | null; onChange: (key: string | null) => void; onBusy: (busy: boolean) => void;
}) {
  const [preview, setPreview] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const request = useRef<XMLHttpRequest | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => () => { if (preview.startsWith("blob:")) URL.revokeObjectURL(preview); }, [preview]);
  function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!uploadFileSchema.safeParse(file).success || (image && !file.type.startsWith("image/"))) { setError("Choisissez un format autorisé de 5 Mo maximum."); return; }
    if (file.type.startsWith("image/")) setPreview(URL.createObjectURL(file));
    const xhr = new XMLHttpRequest(); request.current = xhr;
    xhr.open("POST", "/api/uploads");
    xhr.timeout = 120000;
    setProgress(0); onBusy(true);
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round(event.loaded / event.total * 100)); };
    const finish = () => { setProgress(null); onBusy(false); };
    xhr.onload = () => {
      try {
        const parsed = responseSchema.safeParse(JSON.parse(xhr.responseText));
        if (xhr.status !== 201 || !parsed.success) throw new Error();
        onChange(parsed.data.key);
      } catch { setError("Envoi non confirmé. Réessayez."); setPreview(""); }
      finish();
    };
    xhr.onerror = xhr.ontimeout = () => { setError("Connexion interrompue. Réessayez."); setPreview(""); finish(); };
    xhr.onabort = finish;
    const body = new FormData(); body.set("file", file); xhr.send(body);
  }
  return <div className="space-y-3"><label className="block text-sm">{label}<input type="file" disabled={progress !== null} accept={image ? "image/jpeg,image/png,image/webp" : "application/pdf,image/jpeg,image/png,image/webp"} className="dash-input mt-2" onChange={(event) => upload(event.target.files?.[0])} /></label>
    <p className="text-xs">JPG, PNG, WebP{!image && ", PDF"} · 5 Mo maximum</p>
    {preview && <Image unoptimized src={preview} width={640} height={360} alt="Aperçu du fichier sélectionné" className="aspect-video w-full rounded-xl object-cover" />}
    {progress !== null && <label className="block text-sm">{progress === 100 ? "Vérification du fichier…" : `Envoi : ${progress} %`}<progress className="w-full accent-[#1E4D6B]" value={progress} max={100} /></label>}
    {value && <div className="flex flex-wrap items-center gap-3"><span className="min-w-0 break-all text-xs">{value.split("/").pop()}</span><button type="button" disabled={progress !== null} className="dash-button" onClick={() => { onChange(null); setPreview(""); }}>Retirer</button></div>}
    {error && <p role="alert" className="text-sm">{error}</p>}
  </div>;
}
