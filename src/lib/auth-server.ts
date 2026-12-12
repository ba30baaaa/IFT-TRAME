import "server-only";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "@/db";
import { user } from "@/db/schema";
import type { Role } from "./validations/shared";
import { BusinessError, requireFound } from "@/server/result";

export async function getServerSession() {
  return auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
}

export async function requireAuth() {
  const session = await getServerSession();
  if (!session) throw new BusinessError("UNAUTHENTICATED", "Connexion requise.");
  // Toujours relire les droits ; ne jamais faire confiance à un rôle envoyé par le client.
  const [person] = await db.select({ id: user.id, role: user.role, communityId: user.communityId })
    .from(user).where(eq(user.id, session.user.id)).limit(1);
  return { ...session, user: { ...session.user, ...requireFound(person) } };
}

export async function requireRole(allowedRoles: readonly Role[]) {
  const session = await requireAuth();
  if (!allowedRoles.includes(session.user.role)) throw new BusinessError("FORBIDDEN", "Accès refusé.");
  return session;
}

export async function assertAdminInstitut() { return requireRole(["admin_institut"]); }

export function assertCommunityAccess(actor: { role: Role; communityId: string | null }, communityId: string) {
  if (actor.role !== "admin_institut" && (actor.role !== "responsable_communaute" || actor.communityId !== communityId)) {
    throw new BusinessError("FORBIDDEN", "Accès limité à votre communauté.");
  }
}
