import { strict as assert } from "node:assert";
import { test } from "node:test";
import { communitySchema } from "./communities";
import { eventReportSchema } from "./reports";
import { conventionSchema } from "./conventions";
import { conventionExpiry } from "../convention-status";

test("échéances : délai configuré, expiration et brouillon", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  const convention = { status: "active", endDate: new Date("2026-12-21T00:00:00Z"), renewalAlertDays: 10 } as const;
  assert.equal(conventionExpiry(convention, now).hasRenewalAlert, false);
  assert.equal(conventionExpiry({ ...convention, renewalAlertDays: 25 }, now).effectiveStatus, "a_renouveler");
  assert.equal(conventionExpiry(convention, Date.parse("2027-01-01T00:00:00Z")).effectiveStatus, "expiree");
  assert.equal(conventionExpiry({ ...convention, status: "brouillon" }, Date.parse("2027-01-01T00:00:00Z")).hasRenewalAlert, false);
});

test("les contrats médias refusent le mélange entre entités", () => {
  assert.equal(communitySchema.shape.logoKey.safeParse("communities/logo/photo.png").success, true);
  assert.equal(communitySchema.shape.logoKey.safeParse("communities/cover/photo.png").success, false);
  assert.equal(eventReportSchema.shape.documentKey.safeParse("conventions/document/prive.pdf").success, false);
  assert.equal(conventionSchema.shape.documentKey.safeParse("reports/document/bilan.pdf").success, false);
});

test("les bilans réinitialisent leur validation exclusivement côté serveur", () => {
  const input = { eventId: "event", totalParticipants: 20, womenCount: 10, menCount: 10, ageUnder18Count: 2, age18To25Count: 8, age26To35Count: 5, ageOver35Count: 5, mainThemes: ["Numérique"], keyOutcomes: "Acquis", difficultiesFaced: "", recommendations: "", coverImageKey: null, documentKey: "reports/document/bilan.pdf" };
  assert.equal(eventReportSchema.safeParse(input).success, true);
  assert.equal(eventReportSchema.safeParse({ ...input, isValidatedByIft: true }).success, false);
  assert.equal(eventReportSchema.safeParse({ ...input, womenCount: 30 }).success, false);
});

test("conventions : résumé et clé coexistent avec les URL héritées", () => {
  const input = { title: "Partenariat", referenceCode: "IFT-2026", communityId: null, partnerName: "Partenaire", type: "protocole", status: "active", signedDate: null, startDate: new Date("2026-01-01"), endDate: new Date("2026-12-31"), iftCommitments: "Accueil", partnerCommitments: "Animation", materialOrFinancialScope: "Salle", renewalAlertDays: 45, description: "Résumé", documentKey: "conventions/document/signe.pdf", documentUrl: "https://example.org/convention.pdf" };
  assert.equal(conventionSchema.safeParse(input).success, true);
  assert.equal(conventionSchema.safeParse({ ...input, documentUrl: "javascript:alert(1)" }).success, false);
});
