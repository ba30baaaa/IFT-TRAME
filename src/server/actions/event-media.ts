"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";
import { requireRole } from "@/lib/auth-server";
import { identifier } from "@/lib/validations/shared";
import { getUploadUrl } from "@/server/storage/uploads";
import { requireFound, result } from "@/server/result";

// Les champs *Url contiennent une clé durable, jamais une signature expirante.
export async function getEventMedia(eventId: string) {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    const event = requireFound((await db.select({ cover: events.coverImageUrl, flyer: events.flyerUrl }).from(events)
      .where(and(eq(events.id, identifier.parse(eventId)), actor.role === "admin_institut" ? undefined : eq(events.communityId, actor.communityId ?? ""))).limit(1))[0]);
    const sign = async (key: string | null, usage: "cover" | "flyer") => key?.startsWith("events/") ? getUploadUrl(key, actor, { entityType: "event", entityId: eventId, usage }) : null;
    return { cover: await sign(event.cover, "cover"), flyer: await sign(event.flyer, "flyer") };
  });
}
