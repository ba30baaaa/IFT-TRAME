import { strict as assert } from "node:assert";
import { test } from "node:test";
import { calendarMonths } from "./dashboard-insights";
import { userProfileSchema, ragDocumentSchema, userAccessSchema } from "./validations/dashboard";

test("douze mois calendaires continus, zéros explicites et exclusion des dates hors période", () => {
  const months = calendarMonths([{ month: "2026-12", total: 12 }, { month: "2025-12", total: 99 }, { month: "2027-01", total: 50 }], new Date("2026-12-12T00:00:00Z"));
  assert.equal(months.length, 12);
  assert.deepEqual(months[0], { month: "2026-01", total: 0 });
  assert.deepEqual(months[11], { month: "2026-12", total: 12 });
  assert.equal(calendarMonths([], new Date("2026-01-01T00:00:00Z"))[0].month, "2025-02");
});
test("le contrat profil interdit les permissions et limite la présentation", () => {
  const profile = { id: "user", name: "Responsable", jobTitle: "Référent", bio: null };
  assert.equal(userProfileSchema.safeParse(profile).success, true);
  assert.equal(userProfileSchema.safeParse({ ...profile, role: "admin_institut" }).success, false);
  assert.equal(userProfileSchema.safeParse({ ...profile, bio: "a".repeat(1001) }).success, false);
  assert.equal(userAccessSchema.safeParse({ id: "user", role: "responsable_communaute", communityId: null }).success, false);
});
test("le document source est séparé du texte et de la validation RAG", () => {
  const document = { sourceType: "note_cadrage", sourceId: "event", title: "Note", content: "Texte relu", documentKey: "documents/document/source.pdf" };
  assert.equal(ragDocumentSchema.safeParse(document).success, true);
  assert.equal(ragDocumentSchema.safeParse({ ...document, content: "" }).success, false);
  assert.equal(ragDocumentSchema.safeParse({ ...document, documentKey: "conventions/document/prive.pdf" }).success, false);
  assert.equal(ragDocumentSchema.safeParse({ ...document, isValidated: true }).success, false);
});
