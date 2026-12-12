import { z } from "zod";
import { count, identifier, narrative, period, shortText, slug, webUrl } from "./shared";

const storedFile = z.string().regex(/^events\/(?:cover\/|flyer\/)?[a-zA-Z0-9._-]+$/).max(300).nullable().optional();
export const notionPageUrlSchema = z.url().max(2048).refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password &&
    ["notion.so", "www.notion.so", "notion.site"].some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
}, "Lien HTTPS Notion requis.");

export const eventSchema = z.strictObject({
  title: shortText, slug, description: narrative, communityId: identifier,
  eventType: z.enum(["atelier", "meetup", "formation", "conference", "hackathon"]),
  venue: shortText, ...period,
  status: z.enum(["planifie", "confirme", "termine", "annule"]),
  isPublic: z.boolean(), expectedParticipants: count,
  supportsUrls: z.array(webUrl).max(20).default([]),
  location: z.string().trim().max(200).nullable().optional(),
  coverImageUrl: storedFile,
  flyerUrl: storedFile,
  collaborativeNotes: narrative.nullable().optional(),
  notionPageUrl: notionPageUrlSchema.nullable().optional(),
}).refine((data) => data.endDate > data.startDate, {
  message: "La fin doit être postérieure au début.", path: ["endDate"],
});

export const venueConflictSchema = z.strictObject({
  venue: shortText, ...period, excludeEventId: identifier.optional(),
}).refine((data) => data.endDate > data.startDate, { message: "Période invalide." });
