import { z } from "zod";
import { identifier, narrative, roleSchema, shortText } from "./shared";
import { entityUploadKey } from "./uploads";

export const deletionSchema = z.strictObject({
  entity: z.enum(["event", "community", "convention", "event_report"]), id: identifier,
});
export const userAccessSchema = z.strictObject({
  id: identifier, role: roleSchema, communityId: identifier.nullable(),
}).refine((data) => data.role !== "responsable_communaute" || data.communityId !== null,
  { message: "Une communauté est requise pour un responsable.", path: ["communityId"] });
export const ragDocumentSchema = z.strictObject({
  sourceType: z.enum(["bilan_evenement", "convention", "fiche_communaute", "note_cadrage"]),
  sourceId: identifier, title: shortText, content: narrative.min(1),
  documentKey: entityUploadKey("rag_document", "document").nullable().optional(),
});
export const userProfileSchema = z.strictObject({
  id: identifier, name: shortText,
  jobTitle: z.string().trim().max(200).nullable(), bio: z.string().trim().max(1000).nullable(),
});

export const dashboardSections = ["overview", "events", "communities", "reports", "conventions", "agents", "users", "audit"] as const;
export type DashboardSection = typeof dashboardSections[number];
