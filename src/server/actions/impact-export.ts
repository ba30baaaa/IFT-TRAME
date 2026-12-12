"use server";

import { requireRole } from "@/lib/auth-server";
import { getGlobalImpactKpis } from "@/server/queries/reports";
import { logAuditEvent } from "@/server/audit";
import { unwrap } from "@/server/ai/facts";
import { result } from "@/server/result";

export async function exportImpact() {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    const kpis = unwrap(await getGlobalImpactKpis());
    await logAuditEvent(actor, { action: "export_impact", entityType: "event_report" });
    return ["Indicateur;Valeur", `Bilans validés;${kpis.reportsCount}`, `Participations cumulées;${kpis.totalParticipants}`,
      `Moins de 26 ans;${kpis.ageUnder18Count + kpis.age18To25Count}`, `Participations féminines;${kpis.womenCount}`,
      "Statut étudiant;Non mesuré", "Périmètre;Bilans validés autorisés - participations non dédoublonnées"].join("\r\n");
  });
}
