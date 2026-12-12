import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, communities, conventions, eventReports, events, ragDocuments } from "@/db/schema";
import { matchesUploadKey, uploadContextSchema, type UploadContext } from "@/lib/validations/uploads";
import { BusinessError, requireFound } from "@/server/result";
import { canAccessUpload, permitsUploadBinding, type UploadActor } from "./upload-policy";

export async function assertUploadAccess(actor: UploadActor, input: UploadContext, write: boolean) {
  const context = uploadContextSchema.parse(input);
  // Refus avant toute lecture d'une entité confidentielle.
  if (actor.role !== "admin_institut" && ["convention", "rag_document"].includes(context.entityType)) throw new BusinessError("FORBIDDEN", "Accès refusé.");
  let communityId = actor.communityId ?? null;
  if (context.entityId) {
    const table = { event: events, community: communities, convention: conventions, report: eventReports, rag_document: ragDocuments }[context.entityType];
    const row = requireFound((await db.select().from(table).where(eq(table.id, context.entityId)).limit(1))[0]);
    communityId = context.entityType === "community" ? row.id : "communityId" in row ? row.communityId : null;
  }
  if (!canAccessUpload(actor, context, communityId, write)) throw new BusinessError("FORBIDDEN", "Accès limité à votre communauté.");
  return { context, communityId };
}

export async function assertUploadBinding(actor: UploadActor, key: string, context: UploadContext, legacy = false, write = true) {
  const legacyCover = legacy && context.entityType === "event" && context.usage === "cover" && /^events\/flyer\/[a-zA-Z0-9._-]+\.(jpg|png|webp)$/.test(key);
  if (!matchesUploadKey(key, context) && !legacyCover && !(legacy && context.entityType === "event" && /^events\/[a-zA-Z0-9._-]+$/.test(key))) throw new BusinessError("FORBIDDEN", "Clé incompatible avec l’entité ou l’usage.");
  await assertUploadAccess(actor, context, write);
  // Une pièce déjà rattachée suit les droits actuels de sa fiche, même si l'Admin
  // l'avait envoyée avant la création de la communauté (audit sans communityId).
  if (context.entityId && ["community", "report", "convention"].includes(context.entityType)) {
    const table = context.entityType === "community" ? communities : context.entityType === "report" ? eventReports : conventions;
    const row = requireFound((await db.select().from(table).where(eq(table.id, context.entityId)).limit(1))[0]);
    const stored = context.usage === "logo" && "logoKey" in row ? row.logoKey
      : context.usage === "cover" && "coverImageKey" in row ? row.coverImageKey
      : context.usage === "document" && "documentKey" in row ? row.documentKey : null;
    if (stored === key) return;
  }
  const candidates = await db.select({ details: auditLogs.details, actorId: auditLogs.actorId }).from(auditLogs).where(and(eq(auditLogs.entityId, key), eq(auditLogs.entityType, "upload"), eq(auditLogs.action, "upload")));
  const valid = candidates.some((evidence) => permitsUploadBinding(actor, key, context, evidence, legacy));
  if (!valid) throw new BusinessError("FORBIDDEN", "Fichier non autorisé pour cette entité.");
  if ((context.usage === "cover" || context.usage === "logo") && !/\.(jpg|png|webp)$/.test(key)) throw new BusinessError("VALIDATION", "Une image est requise.");
}
