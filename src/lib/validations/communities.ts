import { z } from "zod";
import { count, narrative, shortText, slug, webUrl } from "./shared";
import { entityUploadKey } from "./uploads";

export const communitySchema = z.strictObject({
  name: shortText, slug, description: narrative, domain: shortText,
  referentName: shortText, referentEmail: z.email().max(254),
  referentPhone: z.string().trim().max(40).nullable().default(null),
  publicContactEmail: z.email().max(254).nullable().default(null),
  websiteUrl: webUrl.nullable().default(null),
  partnershipStatus: z.enum(["active", "en_cours", "suspendue", "archivee"]),
  membersCountEstimate: count, isPublic: z.boolean(),
  logoKey: entityUploadKey("community", "logo").nullable().optional(),
  coverImageKey: entityUploadKey("community", "cover").nullable().optional(),
});
