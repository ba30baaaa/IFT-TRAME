import { strict as assert } from "node:assert";
import { test } from "node:test";
import { canAccessUpload, permitsUploadBinding } from "./upload-policy";
import { matchesUploadKey, permittedUploadType, uploadContextSchema } from "@/lib/validations/uploads";

const actor = { id: "referent", role: "responsable_communaute", communityId: "a" } as const;
test("un référent ne peut ni envoyer ni lire une convention ou un document RAG", () => {
  for (const entityType of ["convention", "rag_document"] as const) for (const write of [true, false]) assert.equal(canAccessUpload(actor, { entityType, usage: "document" }, "a", write), false);
});

test("l’audit ne permet pas de détourner une clé ou un identifiant d’entité", () => {
  const context = { entityType: "event", entityId: "event-a", usage: "cover" } as const;
  const evidence = { actorId: actor.id, details: { entityType: "event", usage: "cover", entityId: "event-a", communityId: "a" } };
  assert.equal(permitsUploadBinding(actor, "events/cover/photo.jpg", context, evidence), true);
  assert.equal(permitsUploadBinding(actor, "conventions/document/prive.pdf", context, evidence, true), false);
  assert.equal(permitsUploadBinding(actor, "events/cover/photo.jpg", { ...context, entityId: "event-b" }, evidence), false);
  assert.equal(permitsUploadBinding(actor, "events/cover/photo.jpg", context, { ...evidence, details: { ...evidence.details, communityId: "b" } }), false);
});

test("compatibilité des anciens médias limitée aux événements et images de couverture", () => {
  const old = { actorId: actor.id, details: { communityId: "a" } };
  assert.equal(permitsUploadBinding(actor, "events/photo.jpg", { entityType: "event", usage: "cover" }, old, true), true);
  assert.equal(permitsUploadBinding(actor, "events/prive.pdf", { entityType: "event", usage: "cover" }, old, true), false);
  const evidence = { actorId: actor.id, details: { entityType: "event", usage: "flyer", communityId: "a", legacyEvent: true } };
  assert.equal(permitsUploadBinding(actor, "events/flyer/photo.jpg", { entityType: "event", usage: "cover" }, evidence, true), true);
  assert.equal(permitsUploadBinding(actor, "events/flyer/photo.jpg", { entityType: "event", usage: "cover" }, { ...evidence, details: { ...evidence.details, legacyEvent: false } }, true), false);
});
test("les événements et bilans sont cloisonnés par communauté", () => {
  for (const entityType of ["event", "report"] as const) for (const write of [true, false]) {
    assert.equal(canAccessUpload(actor, { entityType, usage: "cover" }, "b", write), false);
    assert.equal(canAccessUpload(actor, { entityType, usage: "cover" }, "a", write), true);
  }
  assert.equal(canAccessUpload(actor, { entityType: "community", usage: "logo" }, "a", true), false);
  assert.equal(canAccessUpload(actor, { entityType: "community", usage: "logo" }, "a", false), true);
});
test("préfixes et usages ne sont pas interchangeables", () => {
  assert.equal(matchesUploadKey("conventions/document/test.pdf", { entityType: "event", usage: "flyer" }), false);
  assert.equal(matchesUploadKey("events/flyer/test.jpg", { entityType: "event", usage: "cover" }), false);
  assert.equal(matchesUploadKey("events/cover/test.jpg", { entityType: "event", usage: "cover" }), true);
  assert.equal(uploadContextSchema.safeParse({ entityType: "community", usage: "document" }).success, false);
  assert.equal(permittedUploadType({ entityType: "convention", usage: "document" }, "image/png"), false);
  assert.equal(permittedUploadType({ entityType: "community", usage: "cover" }, "application/pdf"), false);
});
