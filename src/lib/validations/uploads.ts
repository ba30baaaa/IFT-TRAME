import { z } from "zod";
import { identifier } from "./shared";

export const uploadContextSchema = z.strictObject({
  entityType: z.enum(["event", "community", "convention", "report", "rag_document"]),
  entityId: identifier.optional(),
  usage: z.enum(["cover", "logo", "flyer", "document"]),
}).refine(({ entityType, usage }) => ({
  event: ["cover", "flyer"], community: ["cover", "logo"], convention: ["document"],
  report: ["cover", "document"], rag_document: ["document"],
})[entityType].includes(usage), "Usage incompatible avec cette entité.");
export type UploadContext = z.infer<typeof uploadContextSchema>;
export const uploadPrefixes = { event: "events", community: "communities", convention: "conventions", report: "reports", rag_document: "documents" } as const;
export function matchesUploadKey(key: string, context: UploadContext) {
  return new RegExp(`^${uploadPrefixes[context.entityType]}/${context.usage}/[a-zA-Z0-9._-]+$`).test(key);
}
export const conventionDocumentKey = z.string().max(400).regex(/^conventions\/document\/[a-zA-Z0-9._-]+$/);
export function entityUploadKey(entityType: UploadContext["entityType"], usage: UploadContext["usage"]) {
  return z.string().max(400).refine((key) => matchesUploadKey(key, { entityType, usage }), "Clé de fichier incompatible.");
}
export function permittedUploadType(context: UploadContext, mime: string) {
  if (context.entityType === "convention") return mime === "application/pdf";
  if (context.entityType === "community" || context.usage === "cover" || context.usage === "logo") return ["image/jpeg", "image/png", "image/webp"].includes(mime);
  return ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(mime);
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const uploadFileSchema = z.file().min(1).max(MAX_UPLOAD_BYTES).mime([
  "image/jpeg", "image/png", "image/webp", "application/pdf",
]);

export function matchesUploadSignature(bytes: Uint8Array, type: string): boolean {
  const startsWith = (values: number[]) => values.every((value, index) => bytes[index] === value);
  switch (type) {
    case "image/jpeg": return startsWith([0xff, 0xd8, 0xff]);
    case "image/png": return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/webp": return bytes.length >= 12 && startsWith([0x52, 0x49, 0x46, 0x46]) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
    case "application/pdf": return startsWith([0x25, 0x50, 0x44, 0x46, 0x2d]);
    default: return false;
  }
}
