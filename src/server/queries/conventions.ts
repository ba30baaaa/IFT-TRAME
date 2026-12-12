import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { conventions, type Convention } from "@/db/schema";
import { assertAdminInstitut } from "@/lib/auth-server";
import { identifier } from "@/lib/validations/shared";
import { logAuditEvent } from "@/server/audit";
import { result, requireFound } from "@/server/result";
import { conventionExpiry } from "@/lib/convention-status";

function withExpiryAlert(convention: Convention) {
  return { ...convention, ...conventionExpiry(convention) };
}

export async function getAllConventions(onlyActive = false) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    await logAuditEvent(actor, { action: "consultation_liste", entityType: "convention" });
    const rows = (await db.select().from(conventions)
      .orderBy(asc(conventions.endDate))).map(withExpiryAlert);
    return onlyActive ? rows.filter((row) => row.effectiveStatus === "active" || row.effectiveStatus === "a_renouveler") : rows;
  });
}

export async function getConventionById(inputId: string) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    await logAuditEvent(actor, { action: "consultation", entityType: "convention", entityId: id });
    const [convention] = await db.select().from(conventions).where(eq(conventions.id, id)).limit(1);
    return withExpiryAlert(requireFound(convention));
  });
}
