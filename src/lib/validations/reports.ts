import { z } from "zod";
import { count, identifier, narrative, shortText } from "./shared";
import { entityUploadKey } from "./uploads";

// Pas d'identité individuelle ni de champs de validation contrôlables par le client.
export const eventReportSchema = z.strictObject({
  eventId: identifier, totalParticipants: count, womenCount: count, menCount: count,
  ageUnder18Count: count, age18To25Count: count, age26To35Count: count, ageOver35Count: count,
  mainThemes: z.array(shortText).max(30), keyOutcomes: narrative,
  difficultiesFaced: narrative, recommendations: narrative,
  coverImageKey: entityUploadKey("report", "cover").nullable().optional(),
  documentKey: entityUploadKey("report", "document").nullable().optional(),
}).refine((data) => data.womenCount + data.menCount <= data.totalParticipants, {
  message: "La répartition H/F dépasse le total.", path: ["totalParticipants"],
}).refine((data) => data.ageUnder18Count + data.age18To25Count + data.age26To35Count + data.ageOver35Count <= data.totalParticipants, {
  message: "La répartition par âge dépasse le total.", path: ["totalParticipants"],
});
