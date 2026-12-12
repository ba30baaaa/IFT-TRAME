import { z } from "zod";
import { requireRole } from "@/lib/auth-server";
import { MAX_UPLOAD_BYTES, uploadContextSchema } from "@/lib/validations/uploads";
import { logAuditEvent } from "@/server/audit";
import { BusinessError } from "@/server/result";
import { deleteUpload, getUploadUrl, uploadFile } from "@/server/storage/uploads";
import { assertUploadAccess } from "@/server/storage/upload-access";

export const maxDuration = 60;

const MAX_REQUEST_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;

async function readFormData(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    throw new BusinessError("VALIDATION", "Un formulaire multipart est requis.");
  }
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) throw new BusinessError("TOO_LARGE", "Fichier trop volumineux.");
  if (!request.body) throw new BusinessError("VALIDATION", "Fichier requis.");
  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) {
        await reader.cancel();
        throw new BusinessError("TOO_LARGE", "Fichier trop volumineux.");
      }
      chunks.push(new Uint8Array(value));
    }
  } finally { reader.releaseLock(); }
  try {
    return await new Response(new Blob(chunks), { headers: { "Content-Type": request.headers.get("content-type")! } }).formData();
  } catch { throw new BusinessError("VALIDATION", "Formulaire invalide."); }
}

export async function POST(request: Request) {
  try {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    // Protection CSRF indépendante des Server Actions, avec origine stricte.
    if (request.headers.get("origin") !== new URL(request.url).origin) throw new BusinessError("FORBIDDEN", "Origine non autorisée.");
    if (actor.role === "responsable_communaute" && !actor.communityId) throw new BusinessError("FORBIDDEN", "Communauté requise.");
    const form = await readFormData(request);
    const input = form.get("file");
    if (!(input instanceof File) || form.getAll("file").length !== 1 || [...form.keys()].some((key) => !["file", "entityType", "entityId", "usage"].includes(key) || form.getAll(key).length !== 1)) {
      throw new BusinessError("VALIDATION", "Un seul fichier est requis dans le champ file.");
    }
    // Compatibilité avec le formulaire Événements existant ; jamais d'inférence vers une entité privée.
    const legacy = !form.has("entityType") && !form.has("usage") && !form.has("entityId");
    const context = uploadContextSchema.parse(legacy ? { entityType: "event", usage: "flyer" } : {
      entityType: form.get("entityType"), usage: form.get("usage"), entityId: form.get("entityId") ?? undefined,
    });
    const { communityId } = await assertUploadAccess(actor, context, true);
    const uploaded = await uploadFile(input, actor, context);
    try {
      await logAuditEvent(actor, { action: "upload", entityType: "upload", entityId: uploaded.key,
        details: { ...context, legacyEvent: legacy, fileName: uploaded.fileName, contentType: input.type, size: input.size, communityId } });
      const url = await getUploadUrl(uploaded.key, actor, context);
      return Response.json({ url, ...uploaded }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (error: unknown) {
      await deleteUpload(uploaded.key).catch(() => undefined);
      throw error;
    }
  } catch (error: unknown) {
    const code = error instanceof BusinessError ? error.code : error instanceof z.ZodError ? "VALIDATION" : "INTERNAL";
    const status = ({ UNAUTHENTICATED: 401, FORBIDDEN: 403, VALIDATION: 400, TOO_LARGE: 413, STORAGE_UNAVAILABLE: 503 } as Record<string, number>)[code] ?? 500;
    return Response.json({ error: error instanceof BusinessError ? error.message : "Envoi impossible. Vérifiez le fichier et réessayez." }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
