import "server-only";
import { asc, and, count, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { communities } from "@/db/schema";
import { requireRole } from "@/lib/auth-server";
import { identifier } from "@/lib/validations/shared";
import { result, requireFound } from "@/server/result";

// Projection publique explicite : jamais de coordonnées personnelles du référent.
const publicFields = {
  id: communities.id, name: communities.name, slug: communities.slug,
  description: communities.description, domain: communities.domain,
  publicContactEmail: communities.publicContactEmail, websiteUrl: communities.websiteUrl,
  membersCountEstimate: communities.membersCountEstimate,
};

export async function getPublicCommunities() {
  return result(() => db.select(publicFields).from(communities)
    .where(and(eq(communities.isPublic, true), ne(communities.partnershipStatus, "archivee"))).orderBy(asc(communities.name)).limit(100));
}

export async function getPublicActiveCommunitiesCount() {
  return result(async () => {
    const [row] = await db.select({ total: count() }).from(communities)
      .where(and(eq(communities.isPublic, true), eq(communities.partnershipStatus, "active")));
    return row.total;
  });
}

export async function getAllCommunities() {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    return db.select().from(communities).where(actor.role === "admin_institut" ? undefined : eq(communities.id, actor.communityId ?? ""))
      .orderBy(asc(communities.name)).limit(100);
  });
}

export async function getCommunityBySlug(input: string) {
  return result(async () => {
    const slug = identifier.parse(input);
    const [community] = await db.select(publicFields).from(communities)
      .where(and(eq(communities.slug, slug), eq(communities.isPublic, true))).limit(1);
    return requireFound(community);
  });
}
