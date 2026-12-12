"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import { ragDocumentSchema } from "@/lib/validations/dashboard";
import { addRagDocument, updateRagDocument, validateRagDocument } from "@/server/actions/dashboard";
import { getDocumentMedia } from "@/server/actions/document-media";
import { DashboardDrawer } from "./dashboard-drawer";
import { RegistryUpload } from "./registry-upload";
import { labels } from "./form-contracts";

type DocumentRow = NonNullable<DashboardData["restricted"]>["documents"][number];
function useDocumentUrl(id?: string, key?: string | null) {
  const [url, setUrl] = useState<string | null>(null), [error, setError] = useState("");
  useEffect(() => {
    if (!id || !key) return;
    let active = true;
    async function refresh() { try { const response = await getDocumentMedia(id!); if (active) { if (response.ok) { setUrl(response.data); setError(""); } else setError(response.error.message); } } catch { if (active) setError("Fichier source indisponible. Fermez puis rouvrez le document pour réessayer."); } }
    void refresh(); const timer = window.setInterval(() => void refresh(), 45 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [id, key]);
  return { url: key ? url : null, error };
}

export function DocumentCatalog({ data, search }: { data: DashboardData; search: string }) {
  const [opened, setOpened] = useState<string | null>(null), [status, setStatus] = useState("");
  if (!data.restricted || data.actor.role !== "admin_institut") return null;
  const rows = data.restricted.documents.filter((item) => `${item.title} ${labels[item.sourceType]}`.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr")) && (!status || String(item.isValidated) === status));
  const row = data.restricted.documents.find((item) => item.id === opened);
  return <section className="space-y-5 [&_select]:text-base"><h2 className="font-display text-3xl">Catalogue documentaire</h2><p className="text-sm">Le fichier source est archivé. Seul le contenu texte relu et validé est exploitable par le RAG ; joindre un PDF ne déclenche aucune extraction.</p><label className="block text-sm">Statut de validation<select className="dash-input mt-2" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Tous</option><option value="true">Validé RAG</option><option value="false">En attente</option></select></label><p role="status" className="text-sm">{rows.length} document{rows.length > 1 ? "s" : ""}</p>
    <div className="space-y-4">{rows.map((item) => <article key={item.id} className="dash-card min-w-0 space-y-3 [overflow-wrap:anywhere]"><h3 className="font-semibold">{item.title}</h3><p className="text-sm">{labels[item.sourceType]} · {item.isValidated ? "Validé RAG" : "En attente"}</p><p className="text-xs">{item.documentKey ? "Fichier source archivé" : "Sans fichier source"}</p><button className="dash-button" onClick={() => setOpened(item.id)}>Voir les détails →</button></article>)}</div>{!rows.length && <p className="text-sm">Aucun document ne correspond aux filtres.</p>}
    {row && <DocumentDetail key={row.id} row={row} onClose={() => setOpened(null)} />}
  </section>;
}

function DocumentDetail({ row, onClose }: { row: DocumentRow; onClose: () => void }) {
  const [editing, setEditing] = useState(false), [pending, setPending] = useState(false), [message, setMessage] = useState("");
  const { url, error } = useDocumentUrl(row.id, row.documentKey), router = useRouter();
  async function validate() {
    if (pending) return; setPending(true); setMessage("");
    try { const response = await validateRagDocument(row.id); setMessage(response.ok ? "Document validé pour le RAG." : response.error.message); if (response.ok) router.refresh(); } catch { setMessage("Validation non confirmée. Réessayez."); } finally { setPending(false); }
  }
  if (editing) return <DocumentEditor row={row} onClose={() => setEditing(false)} />;
  return <DashboardDrawer wide title={row.title} onClose={() => { if (!pending) onClose(); }}><div className="space-y-6 [overflow-wrap:anywhere]">
    <p className="text-sm">{labels[row.sourceType]} · {row.isValidated ? "Validé RAG" : "En attente"}</p>
    <section className="space-y-3"><h3 className="font-semibold">Fichier source archivé</h3><p className="text-sm">Conservé dans le stockage privé ; aucune extraction automatique. Il ne remplace pas le texte ci-dessous.</p>
      {url ? <a className="dash-button inline-flex min-h-11 items-center" href={url} target="_blank" rel="noopener noreferrer">Ouvrir le fichier source original</a> : <p className="text-sm">{row.documentKey ? "Lien en cours de chargement ou indisponible." : "Aucun fichier source associé."}</p>}
      {error && <p role="alert" className="text-sm">{error}</p>}
    </section>
    <section className="space-y-3"><h3 className="font-semibold">Contenu texte interrogé par les Agents IA</h3><p className="text-xs">Ce texte n’est exploitable qu’après validation. Une modification réinitialise la validation et l’indexation.</p><p className="whitespace-pre-wrap text-sm leading-7">{row.content}</p></section>
    <div className="flex flex-wrap gap-3"><button className="dash-button" disabled={pending} onClick={() => setEditing(true)}>Modifier le texte ou le fichier source</button>{!row.isValidated && <button className="dash-primary" disabled={pending} onClick={validate}>{pending ? "Validation…" : "Valider pour le RAG"}</button>}</div>{message && <p role="status" className="text-sm">{message}</p>}
  </div></DashboardDrawer>;
}

export function DocumentEditor({ row, onClose }: { row?: DocumentRow; onClose: () => void }) {
  const [step, setStep] = useState(0), [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false), [pending, setPending] = useState(false), [message, setMessage] = useState("");
  const [key, setKey] = useState(row?.documentKey ?? null);
  const errorBox = useRef<HTMLParagraphElement>(null), lock = useRef(false), router = useRouter();
  const source = useDocumentUrl(row?.id, row?.documentKey);
  useEffect(() => { if (message) errorBox.current?.focus(); }, [message]);
  useEffect(() => { if (!dirty) return; const warn = (event: BeforeUnloadEvent) => event.preventDefault(); window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (lock.current || busy) return;
    const form = new FormData(event.currentTarget);
    const parsed = ragDocumentSchema.safeParse({ sourceType: row?.sourceType ?? form.get("sourceType"), sourceId: row?.sourceId ?? form.get("sourceId"), title: form.get("title"), content: form.get("content"), documentKey: key });
    if (!parsed.success) { const issue = parsed.error.issues[0]; setStep(issue?.path[0] === "content" || issue?.path[0] === "documentKey" ? 1 : 0); setMessage("Renseignez un titre, un identifiant de source existante (200 caractères maximum) et un texte de 1 à 10 000 caractères."); return; }
    lock.current = true; setPending(true); setMessage("");
    try { const response = row ? await updateRagDocument(row.id, parsed.data) : await addRagDocument(parsed.data); if (!response.ok) { setMessage(response.error.message); return; } router.refresh(); onClose(); } catch { setMessage("Enregistrement non confirmé. Vos saisies sont conservées."); } finally { lock.current = false; setPending(false); }
  }
  return <DashboardDrawer wide title={row ? "Modifier le document" : "Ajouter un document de référence"} onClose={() => { if (!pending && !busy && (!dirty || window.confirm("Abandonner les modifications non enregistrées ?"))) onClose(); }}><form onSubmit={submit} noValidate onChange={() => setDirty(true)} className="space-y-5 [&_input]:text-base [&_select]:text-base [&_textarea]:text-base"><p className="text-sm">Étape {step + 1} / 2 · {step === 0 ? "Source et titre" : "Texte de référence et fichier source"}</p>{row && <p className="border-l-4 border-[#1E4D6B] p-3 text-sm">L’enregistrement réinitialise la validation RAG et l’indexation. Le lien avec la source reste inchangé. Les textes issus d’un bilan peuvent être resynchronisés lors de sa prochaine soumission.</p>}
    <fieldset disabled={pending || busy} className="space-y-5"><div hidden={step !== 0} className={step !== 0 ? "hidden" : "space-y-4"}><label className="block text-sm">Titre<input className="dash-input mt-2" name="title" maxLength={200} defaultValue={row?.title ?? ""} /></label><label className="block text-sm">Type de source<select className="dash-input mt-2" name="sourceType" disabled={!!row} defaultValue={row?.sourceType ?? "note_cadrage"}>{["bilan_evenement", "convention", "fiche_communaute", "note_cadrage"].map((type) => <option key={type} value={type}>{labels[type]}</option>)}</select></label><label className="block text-sm">Identifiant de la source existante<input className="dash-input mt-2" name="sourceId" readOnly={!!row} maxLength={200} defaultValue={row?.sourceId ?? ""} /></label><p className="text-xs">Un seul document RAG par source. Un bilan doit être validé IFT avant son utilisation documentaire.</p></div>
    <div hidden={step !== 1} className={step !== 1 ? "hidden" : "space-y-4"}><label className="block text-sm">Contenu texte relu pour les Agents IA<textarea className="dash-input mt-2" name="content" rows={12} maxLength={10000} defaultValue={row?.content ?? ""} /></label><p className="text-xs">Copiez ou rédigez le texte utile : un PDF ou une image n’est pas automatiquement extrait ni interrogé.</p><RegistryUpload label="Fichier source original (facultatif)" context={{ entityType: "rag_document", entityId: row?.id, usage: "document" }} value={key} initialUrl={source.url} onChange={(value) => { setKey(value); setDirty(true); }} onBusy={setBusy} /></div></fieldset>
    {message && <p ref={errorBox} tabIndex={-1} role="alert" className="border-l-4 border-[#1E4D6B] p-3 text-sm">{message}</p>}<div className="flex flex-wrap gap-3">{step === 1 && <button className="dash-button" type="button" disabled={pending || busy} onClick={() => setStep(0)}>Précédent</button>}{step === 0 ? <button className="dash-primary" type="button" disabled={pending || busy} onClick={() => setStep(1)}>Continuer</button> : <button className="dash-primary" disabled={pending || busy}>{pending ? "Enregistrement…" : "Enregistrer en attente de validation"}</button>}</div>
  </form></DashboardDrawer>;
}
