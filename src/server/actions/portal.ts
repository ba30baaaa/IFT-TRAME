"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { requireAuth } from "@/lib/auth-server";
import { portalSchema } from "@/lib/validations/portal";
import { db } from "@/db";
import { session as sessions } from "@/db/schema";
import { logAuditEvent } from "@/server/audit";

export async function verifyPortal(input: unknown): Promise<{ ok: boolean; message?: string }> {
  const selected = portalSchema.safeParse(input);
  try {
    const actor = await requireAuth();
    const mismatch = actor.user.role === "responsable_communaute" && selected.data === "direction";
    const allowed = selected.success && (actor.user.role === "admin_institut"
      || (actor.user.role === "responsable_communaute" && !!actor.user.communityId && !mismatch));
    if (!allowed) {
      // Révocation serveur avant toute réponse : ne dépend jamais d'un signOut client.
      await db.delete(sessions).where(eq(sessions.id, actor.session.id));
      await auth.api.signOut({ headers: await headers() });
      await logAuditEvent(actor.user, { action: "refus_acces_portail", entityType: "authentification" });
      return { ok: false, message: mismatch
        ? "Ce compte est rattaché à un espace Référent. Sélectionnez l’espace Référent Communauté pour continuer."
        : "Ce compte n’est pas habilité à accéder au portail interne." };
    }
    await logAuditEvent(actor.user, { action: "connexion_portail", entityType: "authentification" });
    return { ok: true };
  } catch {
    // Si la vérification ou l'audit échoue, aucune navigation autorisée.
    try { await auth.api.signOut({ headers: await headers() }); } catch { /* Refus fermé ; aucune donnée privée retournée. */ }
    return { ok: false, message: "Connexion non validée. Réessayez ou contactez l’IFT." };
  }
}

export async function signOutPortal() {
  const actor = await requireAuth();
  await auth.api.signOut({ headers: await headers() });
  await logAuditEvent(actor.user, { action: "deconnexion_portail", entityType: "authentification" });
  redirect("/ift-trame");
}
