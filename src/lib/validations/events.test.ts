import { strict as assert } from "node:assert";
import { test } from "node:test";
import { eventSchema, notionPageUrlSchema } from "./events";

test("Notion refuse les protocoles actifs et domaines trompeurs", () => {
  for (const url of ["javascript:alert(1)", "https://notion.so.example.com/page", "https://example.com/page", "http://notion.so/page", "https://user:password@notion.so/page"]) assert.equal(notionPageUrlSchema.safeParse(url).success, false);
  for (const url of ["https://notion.so/page", "https://communaute.notion.site/page"]) assert.equal(notionPageUrlSchema.safeParse(url).success, true);
});

test("les médias d’événement stockent une clé durable, pas une URL signée", () => {
  const base = { title: "Atelier", slug: "atelier", description: "Présentation", communityId: "communaute", eventType: "atelier", venue: "Auditorium", startDate: "2026-12-20T14:00:00Z", endDate: "2026-12-20T17:00:00Z", status: "planifie", isPublic: false, expectedParticipants: 0 };
  assert.equal(eventSchema.safeParse({ ...base, coverImageUrl: "events/123-visuel.jpg" }).success, true);
  assert.equal(eventSchema.safeParse({ ...base, coverImageUrl: "https://example.com/private?signature=secret" }).success, false);
  assert.equal(eventSchema.safeParse({ ...base, coverImageUrl: "events/../autre.jpg" }).success, false);
});
