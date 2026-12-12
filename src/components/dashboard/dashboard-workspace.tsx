"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import type { DashboardSection } from "@/lib/validations/dashboard";
import { DashboardShell, type NavigationItem } from "./dashboard-shell";
import { Cockpit } from "./cockpit";
import { Registry } from "./registry";
import { AgentsPanel } from "./agents-panel";
import { EntityForm } from "./entity-form";
import type { FormKind } from "./form-contracts";
import { useDashboardGuides } from "@/lib/use-dashboard-guides";
import { GuideTrigger, MenuGuide, WelcomeGuide } from "./dashboard-guides";

export function DashboardWorkspace({ data, navigation, initialSection, initialId }: { data: DashboardData; navigation: NavigationItem[]; initialSection: DashboardSection; initialId?: string }) {
  const [section, setSection] = useState(initialSection);
  const [selectedId, setSelectedId] = useState(initialId);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ kind: FormKind; row?: Record<string, unknown> } | null>(null);
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);
  const router = useRouter();
  const guideRole = data.actor.role === "admin_institut" ? "admin_institut" : "responsable_communaute";
  const guides = useDashboardGuides(data.actor.id, guideRole, section);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible" && !editing && !agentDrawerOpen && !guides.welcomeOpen && !document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) router.refresh(); };
    const interval = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, [editing, agentDrawerOpen, router, guides.welcomeOpen]);
  function navigate(next: DashboardSection) {
    if (!navigation.some((item) => item.section === next)) return;
    setSection(next); setSearch(""); setSelectedId(undefined);
    window.history.replaceState(null, "", `/dashboard?section=${next}`);
  }
  function edit(kind: FormKind, row?: Record<string, unknown>) { setEditing({ kind, row }); }
  const matches = [
    ...data.events.map((item) => ({ id: item.id, title: item.title, section: "events" as const })),
    ...data.communities.map((item) => ({ id: item.id, title: item.name, section: "communities" as const })),
    ...(data.restricted?.conventions ?? []).map((item) => ({ id: item.id, title: item.title, section: "conventions" as const })),
    ...data.reports.map((item) => ({ id: item.id, title: `Bilan · ${data.events.find((event) => event.id === item.eventId)?.title ?? "Activité"}`, searchText: `${item.keyOutcomes} ${item.mainThemes.join(" ")}`, section: "reports" as const })),
    ...(data.restricted?.users ?? []).map((item) => ({ id: item.id, title: `${item.name} · ${item.jobTitle ?? ""} · ${item.email}`, section: "users" as const })),
  ].filter((item) => `${item.title} ${"searchText" in item ? item.searchText : ""}`.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr")));
  return <DashboardShell data={data} navigation={navigation} section={section} onNavigate={navigate} search={search}
    onSearch={(value) => { setSearch(value); setSelectedId(undefined); }} onCreate={edit} guide={<GuideTrigger guides={guides} section={section} />}>
    {search && <section className="dash-card mb-6" aria-label="Résultats de recherche globale"><h2 className="font-semibold">Recherche globale · {matches.length} résultats</h2><div className="mt-3 flex flex-wrap gap-2">{matches.slice(0, 20).map((item) => <button key={`${item.section}-${item.id}`} className="dash-button" onClick={() => { navigate(item.section); setSelectedId(item.id); }}>{item.title}</button>)}</div>{matches.length > 20 && <p className="mt-3 text-sm">20 premiers résultats. Affinez votre recherche.</p>}</section>}
    <div id="dashboard-menu-content" tabIndex={-1}>
    {section === "overview" ? <Cockpit data={data} onCreate={edit} onNavigate={navigate} onOpenEntity={(target, id) => { navigate(target); setSelectedId(id); }} onAgentDrawerOpenChange={setAgentDrawerOpen} />
      : section === "agents" ? data.restricted && <AgentsPanel data={data} search={search} onAdd={() => edit("document")} />
       : <Registry key={section} section={section} data={data} search={search} selectedId={selectedId} onEdit={edit} />}
    </div>
    {selectedId && <button className="dash-button mt-6" onClick={() => { setSelectedId(undefined); window.history.replaceState(null, "", `/dashboard?section=${section}`); }}>Afficher toute la liste</button>}
    {editing && <EntityForm kind={editing.kind} row={editing.row} data={data} onClose={() => setEditing(null)} />}
    {guides.welcomeOpen && <WelcomeGuide key={`welcome-${guides.welcomeStep}`} guides={guides} role={guideRole} />}
    {guides.menuOpen && <MenuGuide key={`${data.actor.id}:${guideRole}:${section}:${guides.menuRevision}`} guides={guides} role={guideRole} section={section} />}
  </DashboardShell>;
}
