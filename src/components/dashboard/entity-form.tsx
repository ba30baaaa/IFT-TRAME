"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import { createEvent, updateEvent } from "@/server/actions/events";
import { createCommunity, updateCommunity } from "@/server/actions/communities";
import { createConvention, updateConvention } from "@/server/actions/conventions";
import { submitEventReport } from "@/server/actions/reports";
import { addRagDocument, updateUserAccess } from "@/server/actions/dashboard";
import { DashboardDrawer } from "./dashboard-drawer";
import { contracts, labels, type Field, type FormKind } from "./form-contracts";
import { EventEditor } from "./event-editor";
import { RegistryEditor } from "./registry-editor";
import { DocumentEditor } from "./documents-panel";

export function EntityForm({ kind, row, data, onClose }: { kind: FormKind; row?: Record<string, unknown>; data: DashboardData; onClose: () => void }) {
  if (kind === "document") return data.restricted && data.actor.role === "admin_institut" ? <DocumentEditor onClose={onClose} /> : null;
  if (kind === "community" || kind === "report" || kind === "convention") return <RegistryEditor kind={kind} data={data} row={row} onClose={onClose} />;
  return <LegacyEntityForm kind={kind} row={row} data={data} onClose={onClose} />;
}
function LegacyEntityForm({ kind, row, data, onClose }: { kind: FormKind; row?: Record<string, unknown>; data: DashboardData; onClose: () => void }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [dirty, setDirty] = useState(false);
  const [step, setStep] = useState(0);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const router = useRouter();
  const contract = contracts[kind];
  const essentials: Record<FormKind, string[]> = { event: ["title", "communityId", "startDate", "endDate"], community: ["name", "domain", "referentName", "referentEmail"], report: ["eventId", "totalParticipants", "keyOutcomes", "mainThemes"], convention: ["title", "partnerName", "startDate", "endDate"], document: ["title", "sourceType", "sourceId", "content"], user: ["id", "role", "communityId"] };
  const fields = [...essentials[kind].flatMap((key) => contract.fields.filter((field) => field.key === key)), ...contract.fields.filter((field) => !essentials[kind].includes(field.key))];
  const admin = data.actor.role === "admin_institut";
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => { if (message) errorBox.current?.focus(); }, [message]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const input: Record<string, unknown> = {};
    for (const config of contract.fields) {
      const value = String(form.get(config.key) ?? "");
      input[config.key] = config.type === "checkbox" ? form.has(config.key)
        : config.type === "number" ? Number(value)
        : config.type === "array" ? value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)
        : config.nullable && !value ? null : config.type === "date" && value ? new Date(`${value}:00Z`) : value;
    }
    if (!admin && kind === "event") input.communityId = data.actor.communityId;
    const parsed = contract.schema.safeParse(input);
    if (!parsed.success) { const fieldIndex = fields.findIndex((field) => field.key === parsed.error.issues[0]?.path[0]); if (fieldIndex >= 0) setStep(Math.floor(fieldIndex / 4)); setMessage(parsed.error.issues.map((issue) => `${issue.path.join(".")} : ${issue.message}`).join(" ; ")); return; }
    setPending(true); setMessage("");
    try {
      const id = typeof row?.id === "string" ? row.id : undefined;
      const response = kind === "event" ? await (id ? updateEvent(id, parsed.data) : createEvent(parsed.data))
        : kind === "community" ? await (id ? updateCommunity(id, parsed.data) : createCommunity(parsed.data))
        : kind === "convention" ? await (id ? updateConvention(id, parsed.data) : createConvention(parsed.data))
        : kind === "report" ? await submitEventReport(parsed.data)
        : kind === "document" ? await addRagDocument(parsed.data) : await updateUserAccess(parsed.data);
      if (!response.ok) { setMessage(response.error.message); return; }
      router.refresh(); onClose();
    } catch { setMessage("Enregistrement impossible. Vérifiez votre connexion puis réessayez."); }
    finally { setPending(false); }
  }
  function control(config: Field) {
    const initial = row && config.key in row ? row[config.key] : defaults[config.key];
    const value = initial instanceof Date ? initial.toISOString().slice(0, 16) : Array.isArray(initial) ? initial.join("\n") : initial == null ? "" : String(initial);
    const common = { name: config.key, id: `field-${config.key}`, className: "dash-input", defaultValue: value, autoComplete: "off", required: !config.nullable && !["textarea", "array"].includes(config.type ?? "") };
    if (config.key === "communityId") return <select {...common} defaultValue={!admin ? data.actor.communityId ?? "" : value} disabled={!admin}>
      <option value="">Choisir une communauté</option>{data.communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select>;
    if (config.key === "eventId") return <select {...common} disabled={!!row}><option value="">Choisir un événement</option>{data.events.filter((event) => event.status === "termine").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select>;
    if (config.options) return <select {...common} defaultValue={value || config.options[0]}>{config.options.map((option) => <option key={option} value={option}>{labels[option] ?? option}</option>)}</select>;
    if (config.type === "checkbox") return <input id={common.id} name={config.key} type="checkbox" defaultChecked={initial === true} className="size-6 accent-[#1E4D6B]" />;
    if (config.type === "textarea" || config.type === "array") return <textarea {...common} rows={4} />;
    return <input {...common} readOnly={kind === "user" && config.key === "id"} type={config.type === "date" ? "datetime-local" : config.type ?? "text"} min={config.type === "number" ? 0 : undefined} step={config.type === "number" ? 1 : undefined} defaultValue={value || (config.type === "number" ? config.key === "renewalAlertDays" ? 30 : 0 : "")} />;
  }
  const defaults: Record<string, unknown> = { communityId: data.actor.communityId ?? (kind === "event" ? data.communities[0]?.id : null), eventId: data.events.find((event) => event.status === "termine" && !data.reports.some((report) => report.eventId === event.id))?.id, venue: "Institut français du Togo", startDate: new Date(new Date().setUTCHours(9, 0, 0, 0) + 86400000), endDate: new Date(new Date().setUTCHours(11, 0, 0, 0) + 86400000), referentName: data.actor.name, referentEmail: data.actor.email };
  const steps = Math.ceil(contract.fields.length / 4);
  if (kind === "event") return <EventEditor data={data} row={data.events.find((item) => item.id === row?.id)} onClose={onClose} />;
  return <DashboardDrawer title={`${row ? "Modifier" : "Créer"} — ${contract.title}`} onClose={() => { if (!pending && (!dirty || window.confirm("Abandonner les modifications non enregistrées ?"))) onClose(); }}>
    <form noValidate onSubmit={submit} onChange={(event) => { setDirty(true); const target = event.target; if (!row && target instanceof HTMLInputElement && ["title", "name"].includes(target.name)) { const slug = event.currentTarget.elements.namedItem("slug"); if (slug instanceof HTMLInputElement) slug.value = target.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); } }} className="dashboard-ui space-y-5">
      <p className="font-mono-ui text-xs">Étape {step + 1} / {steps} · {step === 0 ? "L’essentiel" : "Précisions"}</p>
      <p className="text-sm">{kind === "report" ? "Statistiques agrégées uniquement. Toute modification nécessite une nouvelle validation IFT." : "Les modifications sont enregistrées dans le journal d’audit."}</p>
      {kind === "document" && step === 0 && <label className="block text-sm">Importer un texte de référence (UTF-8, 50 Ko maximum)<input type="file" accept="text/plain,.txt" className="dash-input mt-2" onChange={async (event) => { const file = event.currentTarget.files?.[0]; const form = event.currentTarget.form; if (!file) return; if (file.size > 50000 || !file.name.toLowerCase().endsWith(".txt")) { setMessage("Choisissez un fichier texte .txt de moins de 50 Ko."); return; } try { const content = form?.elements.namedItem("content"); if (content instanceof HTMLTextAreaElement) { content.value = await file.text(); setDirty(true); } } catch { setMessage("Lecture du fichier impossible. Collez le contenu manuellement."); } }} /></label>}
      <fieldset disabled={pending} className="grid min-w-0 gap-5">
        {fields.map((config, index) => <label hidden={Math.floor(index / 4) !== step} key={config.key} htmlFor={`field-${config.key}`} className={Math.floor(index / 4) !== step ? "hidden" : "flex min-w-0 flex-col gap-2 text-sm"}>
          {config.label}{control(config)}{config.key === "eventId" && !!row && <input type="hidden" name="eventId" value={String(row.eventId)} />}
        </label>)}
      </fieldset>
      {message && <p ref={errorBox} tabIndex={-1} role="alert" className="border-l-4 border-[#1E4D6B] p-3 text-sm">{message}</p>}
      <div className="flex flex-wrap gap-3">{step > 0 && <button type="button" className="dash-button" onClick={() => setStep(step - 1)}>Précédent</button>}{step < steps - 1 ? <button type="button" className="dash-primary" onClick={(event) => { const form = event.currentTarget.form; const controls = form?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('label:not([hidden]) input, label:not([hidden]) select, label:not([hidden]) textarea'); if (controls && Array.from(controls).every((control) => control.reportValidity())) setStep(step + 1); }}>Continuer</button> : <button className="dash-primary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>}</div>
    </form>
  </DashboardDrawer>;
}
