import { strict as assert } from "node:assert";
import { test } from "node:test";
import { MAX_UPLOAD_BYTES, matchesUploadSignature, uploadFileSchema, uploadContextSchema, permittedUploadType, matchesUploadKey } from "./uploads";

test("les quatre formats autorisés sont reconnus par leur signature", () => {
  for (const [type, bytes] of [
    ["image/jpeg", [0xff, 0xd8, 0xff]],
    ["image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    ["image/webp", [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]],
    ["application/pdf", [0x25, 0x50, 0x44, 0x46, 0x2d]],
  ] as const) {
    assert.equal(matchesUploadSignature(new Uint8Array(bytes), type), true);
    assert.equal(matchesUploadSignature(new Uint8Array([1, 2, 3]), type), false);
  }
});

test("le contrat refuse les usages incohérents et identifiants invalides", () => {
  assert.equal(uploadContextSchema.safeParse({ entityType: "convention", usage: "cover" }).success, false);
  assert.equal(uploadContextSchema.safeParse({ entityType: "report", usage: "document", entityId: "" }).success, false);
  assert.equal(uploadContextSchema.safeParse({ entityType: "event", usage: "flyer", role: "admin_institut" }).success, false);
});

test("les types et clés sont cloisonnés par entité et usage", () => {
  assert.equal(permittedUploadType({ entityType: "community", usage: "logo" }, "application/pdf"), false);
  assert.equal(permittedUploadType({ entityType: "convention", usage: "document" }, "image/jpeg"), false);
  assert.equal(permittedUploadType({ entityType: "report", usage: "document" }, "application/pdf"), true);
  assert.equal(matchesUploadKey("conventions/document/signe.pdf", { entityType: "event", usage: "flyer" }), false);
  assert.equal(matchesUploadKey("events/cover/../signe.jpg", { entityType: "event", usage: "cover" }), false);
});

test("les fichiers vides, trop volumineux ou non autorisés sont refusés", () => {
  assert.equal(uploadFileSchema.safeParse(new File([], "vide.png", { type: "image/png" })).success, false);
  assert.equal(uploadFileSchema.safeParse(new File(["texte"], "test.txt", { type: "text/plain" })).success, false);
  assert.equal(uploadFileSchema.safeParse(new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], "grand.pdf", { type: "application/pdf" })).success, false);
  assert.equal(uploadFileSchema.safeParse(new File([new Uint8Array(MAX_UPLOAD_BYTES)], "limite.pdf", { type: "application/pdf" })).success, true);
});

test("le plafond de 4 Mo conserve une marge pour le multipart sur Vercel", () => {
  assert.equal(MAX_UPLOAD_BYTES, 4 * 1024 * 1024);
  assert.ok(MAX_UPLOAD_BYTES + 64 * 1024 < 4_500_000);
  assert.equal(uploadFileSchema.safeParse(new File([new Uint8Array(5 * 1024 * 1024)], "ancien-plafond.pdf", { type: "application/pdf" })).success, false);
});
