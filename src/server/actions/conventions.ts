"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { conventions } from "@/db/schema";
import { assertAdminInstitut } from "@/lib/auth-server";
import { conventionSchema } from "@/lib/validations/conventions";
import { identifier } from "@/lib/validations/shared";
import { auditedMutation } from "@/server/audit";
import { result } from "@/server/result";
import { assertUploadBinding } from "@/server/storage/upload-access";

export async function createConvention(input: unknown) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const data = conventionSchema.parse(input);
    if (data.documentKey) await assertUploadBinding(actor, data.documentKey, { entityType: "convention", usage: "document" });
    return auditedMutation(actor, { action: "creation", entityType: "convention" },
      db.insert(conventions).values({ ...data, id: crypto.randomUUID(), createdById: actor.id }).returning({ id: conventions.id }));
  });
}

export async function updateConvention(inputId: string, input: unknown) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    const data = conventionSchema.parse(input);
    if (data.documentKey) await assertUploadBinding(actor, data.documentKey, { entityType: "convention", entityId: id, usage: "document" });
    return auditedMutation(actor, { action: "modification", entityType: "convention" },
      db.update(conventions).set(data).where(eq(conventions.id, id)).returning({ id: conventions.id }));
  });
}
