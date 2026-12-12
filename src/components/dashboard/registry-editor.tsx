"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import { createCommunity, updateCommunity } from "@/server/actions/communities";
import { createConvention, updateConvention } from "@/server/actions/conventions";
import { submitEventReport } from "@/server/actions/reports";
import { contracts, labels, type Field } from "./form-contracts";
import { DashboardDrawer } from "./dashboard-drawer";
import { registryFields, registrySteps, mediaFields, type DetailKind } from "./registry-contracts";
import { RegistryUpload } from "./registry-upload";
import { useRegistryMedia } from "./registry-media";

export function RegistryEditor({ kind, data, row, onClose }: { kind: DetailKind; data: DashboardData; row?: Record<string, unknown>; onClose: () => void }) {
  const [step, setStep] = useState(0), [pending, setPending] = useState(false), [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<Record<string, boolean>>({}), [errors, setErrors] = useState<Record<string, string>>({}), [message, setMessage] = useState("");
  const [media, setMedia] = useState<Record<string, string | null>>(() => Object.fromEntries(mediaFields[kind].map(({ key }) => [key, typeof row?.[key] === "string" ? row[key] : null])));
  const initialEvent = String(row?.eventId ?? data.events.find((event) => event.status === "termine" && !data.reports.some((report) => report.eventId === event.id))?.id ?? "");
  const [eventId, setEventId] = useState(initialEvent);
  const errorBox = useRef<HTMLDivElement>(null), formRef = useRef<HTMLFormElement>(null);
  const router = useRouter(), fields = registryFields(kind), steps = registrySteps[kind];
  const id = typeof row?.id === "string" ? row.id : undefined;
  const existingReport = kind === "report" ? data.reports.find((report) => report.eventId === eventId) : undefined;
  const locked = pending || Object.values(busy).some(Boolean);
  const signed = useRegistryMedia(kind, id ?? "", Object.values(media));
  useEffect(() => { if (message) errorBox.current?.focus(); }, [message, step]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function close() { if (!locked && (!dirty || window.confirm("Abandonner les modifications non enregistrées ?"))) onClose(); }
  function inputData(form: HTMLFormElement) {
    const values = new FormData(form), input: Record<string, unknown> = { ...media };
    for (const field of fields) {
      const value = String(values.get(field.key) ?? "");
      input[field.key] = field.type === "checkbox" ? values.has(field.key) : field.type === "number" ? (value.trim() ? Number(value) : NaN)
        : field.type === "array" ? value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)
        : field.nullable && !value ? null : field.type === "date" && value ? new Date(`${value}:00Z`) : value;
    }
    if (kind === "report") input.eventId = eventId;
    return input;
  }
  function validate(form: HTMLFormElement, currentOnly: boolean) {
    const parsed = contracts[kind].schema.safeParse(inputData(form));
    if (parsed.success) { setErrors({}); setMessage(""); return parsed; }
    const issues = parsed.error.issues.filter((issue) => !currentOnly || steps[step].keys.includes(String(issue.path[0])));
    if (!issues.length && currentOnly) { setErrors({}); setMessage(""); return true; }
    const nextErrors = Object.fromEntries(issues.map((issue) => [String(issue.path[0]), issue.message]));
    setErrors(nextErrors); setMessage("Vérifiez les champs indiqués avant de continuer.");
    const firstKey = String(issues[0]?.path[0]);
    const errorStep = steps.findIndex((item) => item.keys.includes(firstKey) || (item.media && mediaFields[kind].some((field) => field.key === firstKey)));
    if (errorStep >= 0) setStep(errorStep);
    return false;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (locked) return;
    if (step !== steps.length - 1) { if (validate(event.currentTarget, true)) setStep(step + 1); return; }
    const parsed = validate(event.currentTarget, false); if (!parsed || parsed === true) return;
    if (kind === "report" && existingReport && !window.confirm(`${existingReport.isValidatedByIft ? "La validation IFT sera réinitialisée et le RAG resynchronisé. " : ""}${!row ? "Le bilan existant sera remplacé. " : ""}Enregistrer ce bilan ?`)) return;
    setPending(true); setMessage("");
    try {
      const response = kind === "community" ? await (id ? updateCommunity(id, parsed.data) : createCommunity(parsed.data))
        : kind === "convention" ? await (id ? updateConvention(id, parsed.data) : createConvention(parsed.data)) : await submitEventReport(parsed.data);
      if (!response.ok) { setMessage(response.error.message); return; }
      router.refresh(); onClose();
    } catch { setMessage("Enregistrement non confirmé. Vos saisies sont conservées ; réessayez."); } finally { setPending(false); }
  }
  function control(field: Field) {
    const initial = row?.[field.key] ?? (field.key === "renewalAlertDays" ? 30 : field.key === "referentName" ? data.actor.name : field.key === "referentEmail" ? data.actor.email : "");
    const value = initial instanceof Date ? initial.toISOString().slice(0, 16) : Array.isArray(initial) ? initial.join("\n") : String(initial);
    const common = { id: `registry-${field.key}`, name: field.key, autoComplete: "off", className: "dash-input text-base", "aria-invalid": !!errors[field.key], "aria-describedby": errors[field.key] ? `error-${field.key}` : undefined };
    if (field.key === "eventId") return <select {...common} value={eventId} disabled={!!row} onChange={(event) => setEventId(event.target.value)}><option value="">Choisir un événement terminé</option>{data.events.filter((event) => event.status === "termine").map((event) => <option key={event.id} value={event.id}>{event.title}{data.reports.some((report) => report.eventId === event.id) ? " — bilan existant" : ""}</option>)}</select>;
    if (field.key === "communityId") return <select {...common} defaultValue={value}><option value="">Sans communauté</option>{data.communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select>;
    if (field.options) return <select {...common} defaultValue={value || field.options[0]}>{field.options.map((option) => <option key={option} value={option}>{labels[option] ?? option}</option>)}</select>;
    if (field.type === "checkbox") return <input {...common} type="checkbox" defaultChecked={initial === true} className="size-6 accent-[#1E4D6B]" />;
    if (field.type === "textarea" || field.type === "array") return <textarea {...common} rows={4} defaultValue={value} />;
    return <input {...common} type={field.type === "date" ? "datetime-local" : field.key === "referentPhone" ? "tel" : ["websiteUrl", "documentUrl"].includes(field.key) ? "url" : field.type ?? "text"} spellCheck={field.type === "email" ? false : undefined} defaultValue={value || (field.type === "number" ? "0" : "")} min={field.type === "number" ? 0 : undefined} step={field.type === "number" ? 1 : undefined} />;
  }
  if (kind !== "report" && data.actor.role !== "admin_institut") return <DashboardDrawer title="Accès réservé" onClose={onClose}><p>Seul l’Institut peut modifier cette fiche.</p></DashboardDrawer>;
  return <DashboardDrawer wide title={`${row ? "Modifier" : "Créer"} — ${contracts[kind].title}`} onClose={close}>
    <form ref={formRef} noValidate onSubmit={submit} onChange={(event) => { setDirty(true); const target = event.target; if (!row && target instanceof HTMLInputElement && target.name === "name") { const slug = event.currentTarget.elements.namedItem("slug"); if (slug instanceof HTMLInputElement) slug.value = target.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); } }} className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
      <p className="font-mono-ui text-xs">Étape {step + 1} / {steps.length}</p><h3 className="text-xl font-semibold">{steps[step].title}</h3>
      {kind === "report" && existingReport && <p className="border-l-4 border-[#1E4D6B] bg-[#C6D8FF]/30 p-4 text-sm" role="status">{!row && "Cet événement possède déjà un bilan : il sera remplacé. "}{existingReport.isValidatedByIft ? "La validation IFT sera réinitialisée et le RAG resynchronisé après enregistrement." : "Le RAG sera resynchronisé après enregistrement ; une validation IFT sera nécessaire."}</p>}
      {message && <div ref={errorBox} role="alert" tabIndex={-1} className="border-l-4 border-[#1E4D6B] p-3 text-sm"><p>{message}</p>{Object.entries(errors).map(([key, error]) => <button key={key} className="block min-h-11 text-left underline" type="button" onClick={() => { const index = steps.findIndex((part) => part.keys.includes(key)); if (index >= 0) setStep(index); requestAnimationFrame(() => document.getElementById(`registry-${key}`)?.focus()); }}>{fields.find((field) => field.key === key)?.label ?? "Pièce jointe"} : {error}</button>)}</div>}
      <fieldset disabled={locked} className="space-y-5">{steps.map((part, index) => <div key={part.title} hidden={index !== step} className={index !== step ? "hidden" : "space-y-5"}>
        {part.keys.map((key) => { const field = fields.find((item) => item.key === key); return field ? <div key={key} className="space-y-2"><label htmlFor={`registry-${key}`} className="block text-sm">{field.label}</label>{control(field)}{errors[key] && <p id={`error-${key}`} className="text-sm">{errors[key]}</p>}</div> : null; })}
        {part.media && mediaFields[kind].map((field) => <RegistryUpload key={field.key} label={field.label} context={{ entityType: kind, entityId: id, usage: field.usage }} value={media[field.key]} initialUrl={field.usage === "cover" ? signed.cover : field.usage === "logo" ? signed.logo : signed.document} onChange={(key) => { setMedia((current) => ({ ...current, [field.key]: key })); setDirty(true); }} onBusy={(value) => setBusy((current) => ({ ...current, [field.key]: value }))} />)}
      </div>)}</fieldset>
      <div className="flex flex-wrap gap-3">{step > 0 && <button className="dash-button" type="button" disabled={locked} onClick={() => { setMessage(""); setStep(step - 1); }}>Précédent</button>}<button className="dash-primary" disabled={locked}>{pending ? "Enregistrement…" : step < steps.length - 1 ? "Continuer" : "Enregistrer"}</button></div>
    </form>
  </DashboardDrawer>;
}
