import { matchesUploadKey, type UploadContext } from "@/lib/validations/uploads";
import type { Role } from "@/lib/validations/shared";

export type UploadActor = { id: string; role: Role; communityId?: string | null };
export function canAccessUpload(actor: UploadActor, context: UploadContext, communityId: string | null, write: boolean) {
  if (actor.role === "admin_institut") return true;
  if (context.entityType === "convention" || context.entityType === "rag_document") return false;
  if (context.entityType === "community" && write) return false;
  return actor.role === "responsable_communaute" && !!actor.communityId && actor.communityId === communityId;
}

export function permitsUploadBinding(actor: UploadActor, key: string, context: UploadContext, evidence: { actorId: string | null; details: Record<string, unknown> }, legacy = false) {
  const { details, actorId } = evidence;
  const old = legacy && context.entityType === "event" && details.entityType === undefined && /^events\/[a-zA-Z0-9._-]+$/.test(key);
  // L'ancien formulaire ne transmet pas son usage ; exception image seulement et audit explicite.
  const legacyCover = legacy && context.entityType === "event" && context.usage === "cover" && details.legacyEvent === true && details.usage === "flyer" && /^events\/flyer\/[a-zA-Z0-9._-]+\.(jpg|png|webp)$/.test(key);
  const compatible = old || ((matchesUploadKey(key, context) || legacyCover) && details.entityType === context.entityType &&
    (details.usage === context.usage || legacyCover) && (!details.entityId || details.entityId === context.entityId));
  const image = context.usage !== "cover" && context.usage !== "logo" || /\.(jpg|png|webp)$/.test(key);
  return !!actorId && image && compatible && (actor.role === "admin_institut" || (!!actor.communityId && details.communityId === actor.communityId));
}
