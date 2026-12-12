"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ragDocuments } from "@/db/schema";
import { assertAdminInstitut } from "@/lib/auth-server";
import { identifier } from "@/lib/validations/shared";
import { getUploadUrl } from "@/server/storage/uploads";
import { logAuditEvent } from "@/server/audit";
import { requireFound, result } from "@/server/result";

export async function getDocumentMedia(inputId: string) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    const row = requireFound((await db.select({ documentKey: ragDocuments.documentKey }).from(ragDocuments).where(eq(ragDocuments.id, id)).limit(1))[0]);
    await logAuditEvent(actor, { action: "consultation_document", entityType: "rag_document", entityId: id });
    return row.documentKey ? getUploadUrl(row.documentKey, actor, { entityType: "rag_document", entityId: id, usage: "document" }) : null;
  });
}
