"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import { userAccessSchema, userProfileSchema } from "@/lib/validations/dashboard";
import { updateUserAccess, updateUserProfile } from "@/server/actions/dashboard";
import { DashboardDrawer } from "./dashboard-drawer";
import { UserAvatar } from "./user-avatar";
import { labels } from "./form-contracts";

type UserRow = NonNullable<DashboardData["restricted"]>["users"][number];
export function UsersRegistry({ data, search, selectedId }: { data: DashboardData; search: string; selectedId?: string }) {
  const [opened, setOpened] = useState<string | null>(null), [role, setRole] = useState(""), [community, setCommunity] = useState("");
  if (!data.restricted || data.actor.role !== "admin_institut") return null;
  const communityName = (id: string | null) => data.communities.find((item) => item.id === id)?.name ?? "Sans communauté";
  const rows = data.restricted.users.filter((user) => (!selectedId || user.id === selectedId) && (!role || user.role === role) && (!community || user.communityId === community) && `${user.name} ${user.email} ${user.jobTitle ?? ""} ${communityName(user.communityId)}`.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr")));
  const user = data.restricted.users.find((item) => item.id === opened);
  return <div className="space-y-6 [&_select]:text-base"><h1 className="font-display text-4xl">Utilisateurs & rôles</h1><p className="max-w-prose text-sm">Consultez le profil avant de modifier les accès. Chaque référent reste limité à sa communauté.</p>
    <div className="flex flex-wrap gap-3"><label className="min-w-0 flex-1 text-sm">Rôle<select className="dash-input mt-2" value={role} onChange={(event) => setRole(event.target.value)}><option value="">Tous</option>{["admin_institut", "responsable_communaute", "visiteur_public"].map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select></label><label className="min-w-0 flex-1 text-sm">Communauté<select className="dash-input mt-2" value={community} onChange={(event) => setCommunity(event.target.value)}><option value="">Toutes</option>{data.communities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
    <p role="status" className="text-sm">{rows.length} résultat{rows.length > 1 ? "s" : ""}</p><div className="grid min-w-0 gap-6 xl:grid-cols-2">{rows.map((user) => <article key={user.id} className="dash-card min-w-0 space-y-4 [overflow-wrap:anywhere]"><div className="flex items-start gap-3"><UserAvatar person={user} size={40} /><div className="min-w-0"><h2 className="text-xl font-semibold">{user.name}</h2>{user.jobTitle && <p className="mt-1 text-sm">{user.jobTitle}</p>}</div></div><p className="text-sm"><span className="inline-block border border-[#0E0E0E]/30 px-2 py-1 text-xs">{labels[user.role]}</span></p><p className="text-sm">{communityName(user.communityId)}</p><button className="dash-button" onClick={() => setOpened(user.id)}>Voir les détails →</button></article>)}</div>{!rows.length && <p className="dash-card">Aucun utilisateur ne correspond à vos filtres.</p>}
    {user && <UserDetail key={user.id} user={user} data={data} onClose={() => setOpened(null)} />}
  </div>;
}

function UserDetail({ user, data, onClose }: { user: UserRow; data: DashboardData; onClose: () => void }) {
  const [profile, setProfile] = useState(false), [dirty, setDirty] = useState(false), [pending, setPending] = useState(false), [message, setMessage] = useState("");
  const [role, setRole] = useState(user.role), [communityId, setCommunityId] = useState(user.communityId ?? ""), [confirm, setConfirm] = useState(false);
  const lock = useRef(false), router = useRouter();
  const own = user.id === data.actor.id;
  useEffect(() => { if (!dirty) return; const warn = (event: BeforeUnloadEvent) => event.preventDefault(); window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);
  const communityName = (id: string | null) => data.communities.find((item) => item.id === id)?.name ?? "Sans communauté";
  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (lock.current) return;
    const form = new FormData(event.currentTarget);
    const parsed = userProfileSchema.safeParse({ id: user.id, name: form.get("name"), jobTitle: form.get("jobTitle") || null, bio: form.get("bio") || null });
    if (!parsed.success) { setMessage("Vérifiez le nom (200 caractères), la fonction (200) et la présentation (1 000)."); return; }
    await save(() => updateUserProfile(parsed.data), "Profil enregistré ; les droits restent inchangés.");
  }
  async function save(work: () => ReturnType<typeof updateUserAccess>, success: string) {
    if (lock.current) return; lock.current = true; setPending(true); setMessage("");
    try { const response = await work(); if (!response.ok) { setMessage(response.error.message); return; } setDirty(false); setConfirm(false); setProfile(false); setMessage(success); router.refresh(); }
    catch { setMessage("Enregistrement non confirmé. Réessayez."); } finally { lock.current = false; setPending(false); }
  }
  function accessInput() { return userAccessSchema.safeParse({ id: user.id, role, communityId: role === "responsable_communaute" ? communityId || null : null }); }
  return <DashboardDrawer wide title={user.name} onClose={() => { if (!pending && (!dirty || window.confirm("Abandonner les modifications non enregistrées ?"))) onClose(); }}><div className="min-w-0 space-y-7 [overflow-wrap:anywhere] [&_input]:text-base [&_select]:text-base [&_textarea]:text-base">
    <div className="flex items-center gap-3"><UserAvatar person={user} size={40} /><div><p className="font-semibold">{user.name}</p><p className="text-sm">{labels[user.role]}</p></div></div>
    <dl className="space-y-4 text-sm">{[["Email", user.email], ["Fonction", user.jobTitle], ["Présentation", user.bio], ["Communauté", communityName(user.communityId)], ["Périmètre d’accès", user.role === "admin_institut" ? "Ensemble du dashboard, gestion des droits, conventions privées et base documentaire RAG." : user.role === "responsable_communaute" ? "Événements et bilans de sa communauté ; fiche communautaire en lecture seule. Aucun accès aux conventions, aux droits ou au RAG." : "Vitrine publique uniquement ; aucun accès au dashboard interne."]].map(([label, value]) => <div key={label}><dt className="font-semibold">{label}</dt><dd className="mt-1 whitespace-pre-wrap">{value || "Non renseigné"}</dd></div>)}</dl>
    <section className="space-y-4 border-t border-[#0E0E0E]/20 pt-5"><h3 className="font-semibold">Édition du profil</h3>{!profile ? <button className="dash-button" onClick={() => setProfile(true)}>Modifier le profil</button> : <form onSubmit={saveProfile} onChange={() => setDirty(true)} className="space-y-4"><fieldset disabled={pending} className="space-y-4"><label className="block text-sm">Nom complet<input name="name" autoComplete="name" className="dash-input mt-2" required maxLength={200} defaultValue={user.name} /></label><label className="block text-sm">Fonction<input name="jobTitle" autoComplete="organization-title" className="dash-input mt-2" maxLength={200} defaultValue={user.jobTitle ?? ""} /></label><label className="block text-sm">Courte présentation<textarea name="bio" className="dash-input mt-2" rows={4} maxLength={1000} defaultValue={user.bio ?? ""} /></label></fieldset><button className="dash-primary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer le profil"}</button></form>}</section>
    {message && <p role="status" className="border-l-4 border-[#1E4D6B] p-3 text-sm">{message}</p>}
    <section className="space-y-4 border-t-2 border-[#0E0E0E] pt-6"><h3 className="font-semibold">Gestion des droits & accès</h3>{own ? <p className="text-sm">Vous ne pouvez pas modifier vos propres droits.</p> : <>
      <p className="text-sm">Les changements de droits sont journalisés et déconnectent immédiatement l’utilisateur de tous ses appareils.</p>
      <fieldset disabled={pending || profile} className="space-y-4"><label className="block text-sm">Nouveau rôle<select className="dash-input mt-2" value={role} onChange={(event) => { const parsed = userAccessSchema.shape.role.safeParse(event.target.value); if (parsed.success) setRole(parsed.data); setConfirm(false); setDirty(true); }}><option value="admin_institut">Admin Institut</option><option value="responsable_communaute">Référent de communauté</option>{user.role === "visiteur_public" && <option value="visiteur_public">Visiteur public — accès actuel</option>}</select></label>{role === "responsable_communaute" && <label className="block text-sm">Communauté cible<select className="dash-input mt-2" value={communityId} onChange={(event) => { setCommunityId(event.target.value); setConfirm(false); setDirty(true); }}><option value="">Choisir une communauté</option>{data.communities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}</fieldset>
      {!confirm ? <button className="dash-button" disabled={pending || profile} onClick={() => { if (!accessInput().success) { setMessage("Choisissez une communauté pour le référent."); return; } setConfirm(true); }}>Vérifier les impacts</button> : <div className="space-y-4 border border-[#0E0E0E]/25 bg-[#C6D8FF]/30 p-4"><h4 className="font-semibold">Récapitulatif avant enregistrement</h4><p className="text-sm">{labels[user.role]} → {labels[role]}<br />Communauté attribuée : {role === "responsable_communaute" ? communityName(communityId) : "Aucune — accès global pour l’Admin"}</p><p className="text-sm">Toutes les sessions actives de {user.name} seront immédiatement révoquées.</p><div className="flex flex-wrap gap-3"><button className="dash-primary" disabled={pending} onClick={() => { const parsed = accessInput(); if (parsed.success) void save(() => updateUserAccess(parsed.data), "Droits enregistrés ; toutes les sessions ont été révoquées."); }}>{pending ? "Enregistrement…" : "Confirmer les nouveaux accès"}</button><button className="dash-button" disabled={pending} onClick={() => setConfirm(false)}>Annuler</button></div></div>}
    </>}</section>
  </div></DashboardDrawer>;
}
