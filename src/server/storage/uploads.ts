import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { matchesUploadSignature, permittedUploadType, uploadContextSchema, uploadPrefixes, uploadFileSchema, type UploadContext } from "@/lib/validations/uploads";
import { assertUploadAccess, assertUploadBinding } from "./upload-access";
import type { UploadActor } from "./upload-policy";
import { BusinessError } from "@/server/result";

const extensions: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf",
};

function storage() {
  for (const variable of ["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_ENDPOINT_URL_S3", "AWS_REGION"]) {
    if (!process.env[variable]) throw new BusinessError("STORAGE_UNAVAILABLE", "Stockage temporairement indisponible.");
  }
  return new Files({ adapter: neon({ bucket: "uploads" }) });
}

function assertKey(key: string) {
  if (!/^(events|communities|conventions|reports|documents)\/(?:cover\/|logo\/|flyer\/|document\/)?[a-zA-Z0-9._-]+$/.test(key)) throw new BusinessError("VALIDATION", "Clé de fichier invalide.");
  return key;
}

// Bucket privé : ne jamais persister l'URL signée, seulement la clé durable.
export async function getUploadUrl(key: string, actor: UploadActor, context: UploadContext) {
  await assertUploadBinding(actor, key, context, true, false);
  return storage().url(assertKey(key), { expiresIn: 300 });
}

export async function readUpload(key: string, actor: UploadActor, context: UploadContext) {
  await assertUploadBinding(actor, key, context, true, false);
  return storage().download(assertKey(key));
}
export async function deleteUpload(key: string) { return storage().delete(assertKey(key)); }

export async function uploadFile(input: File, actor: UploadActor, inputContext: UploadContext) {
  const context = uploadContextSchema.parse(inputContext);
  await assertUploadAccess(actor, context, true);
  const file = uploadFileSchema.parse(input);
  if (!permittedUploadType(context, file.type)) throw new BusinessError("VALIDATION", "Format incompatible avec cet usage.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesUploadSignature(bytes, file.type)) throw new BusinessError("VALIDATION", "Le contenu ne correspond pas au type de fichier annoncé.");
  const slug = file.name.replace(/\.[^.]*$/, "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "fichier";
  const fileName = `${slug}.${extensions[file.type]}`;
  const key = `${uploadPrefixes[context.entityType]}/${context.usage}/${Date.now()}-${crypto.randomUUID()}-${fileName}`;
  await storage().upload(key, bytes, { contentType: file.type });
  return { key, fileName };
}
