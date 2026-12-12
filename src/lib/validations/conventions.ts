import { z } from "zod";
import { count, identifier, narrative, period, shortText, webUrl } from "./shared";
import { conventionDocumentKey } from "./uploads";

export const conventionSchema = z.strictObject({
  title: shortText, referenceCode: shortText, communityId: identifier.nullable(),
  partnerName: shortText,
  type: z.enum(["convention_annuelle", "accord_partenariat", "grand_rendez_vous", "protocole"]),
  status: z.enum(["brouillon", "active", "a_renouveler", "expiree"]),
  signedDate: z.coerce.date().nullable(), ...period,
  iftCommitments: narrative, partnerCommitments: narrative, materialOrFinancialScope: narrative,
  documentUrl: webUrl.nullable().optional(), renewalAlertDays: count,
  description: narrative.nullable().optional(), documentKey: conventionDocumentKey.nullable().optional(),
}).refine((data) => data.endDate > data.startDate, { message: "Période invalide.", path: ["endDate"] })
  .refine((data) => !data.signedDate || data.signedDate <= data.endDate, { message: "Date de signature invalide.", path: ["signedDate"] });
