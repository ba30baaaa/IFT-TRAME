"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { communities, conventions, eventReports } from "@/db/schema";
import { requireRole, assertAdminInstitut, assertCommunityAccess } from "@/lib/auth-server";
import { identifier } from "@/lib/validations/shared";
import { getUploadUrl } from "@/server/storage/uploads";
import { logAuditEvent } from "@/server/audit";
import { requireFound, result } from "@/server/result";
import { z } from "zod";

const mediaRequest = z.strictObject({ entityType: z.enum(["community", "report", "convention"]), entityId: identifier });
export async function getRegistryMedia(input: unknown) {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    const context = mediaRequest.parse(input);
    const sign = (key: string | null, usage: "cover" | "logo" | "document") => key ? getUploadUrl(key, actor, { ...context, usage }) : null;
    if (context.entityType === "convention") {
      await assertAdminInstitut();
      const row = requireFound((await db.select().from(conventions).where(eq(conventions.id, context.entityId)).limit(1))[0]);
      await logAuditEvent(actor, { action: "consultation_document", entityType: "convention", entityId: row.id });
      return { cover: null, logo: null, document: await sign(row.documentKey, "document") };
    }
    if (context.entityType === "community") {
      assertCommunityAccess(actor, context.entityId);
      const row = requireFound((await db.select().from(communities).where(eq(communities.id, context.entityId)).limit(1))[0]);
      return { cover: await sign(row.coverImageKey, "cover"), logo: await sign(row.logoKey, "logo"), document: null };
    }
    const row = requireFound((await db.select().from(eventReports).where(eq(eventReports.id, context.entityId)).limit(1))[0]);
    assertCommunityAccess(actor, row.communityId);
    return { cover: await sign(row.coverImageKey, "cover"), logo: null, document: await sign(row.documentKey, "document") };
  });
}
