import "server-only";
import { or, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { verification } from "@/db/schema";
import type { Role } from "@/lib/validations/shared";
import { BusinessError } from "./result";

export async function consumeDemoAttempt(role: Role) {
  const key = `ift-demo-limit:${role}`;
  // Limite globale par rôle, partagée entre instances ; aucune confiance dans X-Forwarded-For.
  // Trois lignes stables, sans collecte d'IP ; au plus dix tentatives par minute et par rôle.
  const [accepted] = await db.insert(verification).values({
    id: key, identifier: key, value: "1", expiresAt: new Date(Date.now() + 60000),
  }).onConflictDoUpdate({
    target: verification.id,
    set: {
      value: sql`CASE WHEN ${verification.expiresAt} <= now() THEN '1' ELSE (${verification.value}::integer + 1)::text END`,
      expiresAt: sql`CASE WHEN ${verification.expiresAt} <= now() THEN now() + interval '1 minute' ELSE ${verification.expiresAt} END`,
    },
    setWhere: or(lte(verification.expiresAt, new Date()), sql`${verification.value}::integer < 10`),
  }).returning({ id: verification.id });
  if (!accepted) throw new BusinessError("RATE_LIMITED", "Trop de tentatives. Réessayez dans une minute.");
}
