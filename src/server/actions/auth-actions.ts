"use server";

import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { requireAuth } from "@/lib/auth-server";
import { roleSchema, type Role } from "@/lib/validations/shared";
import { db } from "@/db";
import { session as sessions, user } from "@/db/schema";
import { logAuditEvent } from "@/server/audit";
import { consumeDemoAttempt } from "@/server/demo-rate-limit";
import { BusinessError, requireFound, result } from "@/server/result";

const accounts = {
  admin_institut: { email: "admin@ift-togo.org", redirectTo: "/dashboard" },
  responsable_communaute: { email: "referent@lometech.tg", redirectTo: "/dashboard" },
  visiteur_public: { email: "visiteur@ift-togo.org", redirectTo: "/" },
} as const;

export async function signInDemoRole(input: Role) {
  return result(async () => {
    if (process.env.NODE_ENV === "production" || process.env.IFT_DEMO_LOGIN !== "true") {
      throw new BusinessError("DEMO_DISABLED", "Connexion de démonstration désactivée.");
    }
    const role = roleSchema.parse(input);
    const password = process.env.IFT_DEMO_PASSWORD;
    if (!password || password.length < 16) throw new BusinessError("DEMO_DISABLED", "Configuration de démonstration incomplète.");
    await consumeDemoAttempt(role);
    const account = accounts[role];
    const [person] = await db.select({ id: user.id, role: user.role }).from(user).where(eq(user.email, account.email)).limit(1);
    const actor = requireFound(person);
    if (actor.role !== role) throw new BusinessError("FORBIDDEN", "Compte de démonstration invalide.");
    // Audit préalable : si le journal est indisponible, ne pas ouvrir de session.
    await logAuditEvent(actor, { action: "tentative_connexion_demo", entityType: "user", entityId: actor.id });
    const signedIn = await auth.api.signInEmail({ headers: await headers(), body: { email: account.email, password } });
    try {
      await logAuditEvent(actor, { action: "connexion_demo", entityType: "user", entityId: actor.id });
    } catch {
      // Le cookie du nouveau login ne figure pas nécessairement dans les headers entrants.
      await db.delete(sessions).where(eq(sessions.token, signedIn.token));
      await auth.api.signOut({ headers: await headers() });
      throw new BusinessError("AUDIT_UNAVAILABLE", "Connexion annulée : journal indisponible.");
    }
    return { redirectTo: account.redirectTo };
  });
}

export async function signOutUser() {
  return result(async () => {
    const session = await requireAuth();
    await logAuditEvent(session.user, { action: "deconnexion", entityType: "user", entityId: session.user.id });
    await auth.api.signOut({ headers: await headers() });
    return { redirectTo: "/" };
  });
}
