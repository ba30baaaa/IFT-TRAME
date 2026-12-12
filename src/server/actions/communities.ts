"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { communities } from "@/db/schema";
import { assertAdminInstitut } from "@/lib/auth-server";
import { communitySchema } from "@/lib/validations/communities";
import { identifier } from "@/lib/validations/shared";
import { auditedMutation } from "@/server/audit";
import { result } from "@/server/result";
import { assertUploadBinding } from "@/server/storage/upload-access";
import { communityPublication } from "@/lib/publication";

export async function createCommunity(input: unknown) {
  return result(async () => {
    // Un responsable a déjà une communauté (FK obligatoire) : pas de création d'une autre.
    const { user: actor } = await assertAdminInstitut();
    const data = communityPublication(communitySchema.parse(input));
    if (data.logoKey) await assertUploadBinding(actor, data.logoKey, { entityType: "community", usage: "logo" });
    if (data.coverImageKey) await assertUploadBinding(actor, data.coverImageKey, { entityType: "community", usage: "cover" });
    return auditedMutation(actor, { action: "creation", entityType: "community" },
      db.insert(communities).values({ ...data, id: crypto.randomUUID() }).returning({ id: communities.id }));
  });
}

export async function updateCommunity(inputId: string, input: unknown) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    const data = communityPublication(communitySchema.parse(input));
    if (data.logoKey) await assertUploadBinding(actor, data.logoKey, { entityType: "community", entityId: id, usage: "logo" });
    if (data.coverImageKey) await assertUploadBinding(actor, data.coverImageKey, { entityType: "community", entityId: id, usage: "cover" });
    return auditedMutation(actor, { action: "modification", entityType: "community" },
      db.update(communities).set(data).where(eq(communities.id, id))
        .returning({ id: communities.id }));
  });
}

export async function archiveCommunity(inputId: string) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    return auditedMutation(actor, { action: "archivage", entityType: "community" },
      db.update(communities).set({ partnershipStatus: "archivee", isPublic: false }).where(eq(communities.id, id)).returning({ id: communities.id }));
  });
}
