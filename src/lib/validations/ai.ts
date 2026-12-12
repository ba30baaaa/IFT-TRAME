import { z } from "zod";
import { eventSchema } from "./events";

export const citationSchema = z.strictObject({
  id: z.string().min(1), title: z.string().min(1), sourceType: z.string().min(1),
  sourceId: z.string().nullable(), referenceUrl: z.string().startsWith("/"),
});
export const aiResponseSchema = z.strictObject({
  answer: z.string().min(1).max(16000),
  citations: z.array(citationSchema).max(500),
  extractedPayload: z.record(z.string(), z.unknown()).optional(),
  missingInfo: z.array(z.string().max(1000)).max(50),
  needsConfirmation: z.literal(true),
  disclaimer: z.string().max(1000).includes("À confirmer avant validation"),
});
// Réutilise le contrat métier ; aucun champ de rôle, de validation ou de communauté.
export const extractedEventSchema = z.strictObject({
  title: eventSchema.shape.title, description: eventSchema.shape.description,
  eventType: eventSchema.shape.eventType, venue: eventSchema.shape.venue,
  startDate: z.iso.datetime(), endDate: z.iso.datetime(),
}).refine((value) => Date.parse(value.endDate) > Date.parse(value.startDate), "Période invalide.");
export const aiRequestSchema = z.strictObject({
  agent: z.enum(["community", "events", "conventions", "memory"]),
  query: z.string().trim().min(1).max(12000),
  attachments: z.array(z.strictObject({ type: z.enum(["convention", "community", "report"]), id: z.string().min(1).max(200) })).max(6).default([]),
  history: z.array(z.strictObject({ question: z.string().max(12000), answer: z.string().max(16000) })).max(6).default([]),
});
export type AiResponse = z.infer<typeof aiResponseSchema>;
export type Citation = z.infer<typeof citationSchema>;
