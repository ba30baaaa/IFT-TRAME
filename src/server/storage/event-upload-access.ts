import "server-only";
import type { Actor } from "@/server/audit";
import { assertUploadBinding } from "./upload-access";

export async function assertEventUploads(actor: Actor, keys: (string | null | undefined)[], entityId?: string) {
  for (const [index, key] of keys.entries()) if (key) await assertUploadBinding(actor, key, { entityType: "event", entityId, usage: index === 0 ? "cover" : "flyer" }, true);
}
