import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { inArray } from "drizzle-orm";
import { communityFixtures, demoIds, userFixtures } from "./fixtures/communities";
import { programmingFixtures } from "./fixtures/programming";
import { reportFixtures } from "./fixtures/reports";
import { iftCommunity, iftDocuments, iftEvents } from "./fixtures/ift-events";
import { account, auditLogs, communities, conventions, eventReports, events, ragDocuments, user } from "./schema";

async function seed() {
  const configurationErrors: string[] = [];
  if (process.env.NODE_ENV === "production") configurationErrors.push("NODE_ENV=production interdit le seed");
  if (process.env.IFT_DEMO_SEED !== "true") configurationErrors.push("IFT_DEMO_SEED=true requis");
  const password = process.env.IFT_DEMO_PASSWORD;
  if (!password || password.length < 16) {
    configurationErrors.push("IFT_DEMO_PASSWORD requis (au moins 16 caractères, hors Git)");
  }
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("ep-example")) {
    configurationErrors.push("DATABASE_URL réelle de démonstration requise");
  }
  if (configurationErrors.length) throw new SeedConfigurationError(configurationErrors.join(" ; "));
  // Rétrécissement TypeScript après la validation groupée, sans valeur secrète par défaut.
  if (!password) throw new SeedConfigurationError("IFT_DEMO_PASSWORD requis");
  const { db } = await import("./index");
  const now = new Date();
  const programming = programmingFixtures(now);
  const impact = reportFixtures(now);
  const credentials = await Promise.all(userFixtures.map(async (person) => ({
    id: `credential-${person.id}`, userId: person.id!, accountId: person.id!,
    providerId: "credential", password: await hashPassword(password),
  })));

  // Neon HTTP : un batch atomique, pas de transaction interactive.
  // IDs stables : une relance n'écrase ni les modifications ni les mots de passe.
  // Un conflit sur une autre clé unique interrompt le lot, sans réaffecter un vrai compte.
  await db.batch([
    db.insert(communities).values([...communityFixtures, iftCommunity]).onConflictDoNothing({ target: communities.id }),
    db.insert(user).values(userFixtures).onConflictDoNothing({ target: user.id }),
    db.insert(account).values(credentials).onConflictDoNothing({ target: account.id }),
    db.insert(events).values([...programming.events, ...iftEvents]).onConflictDoNothing({ target: events.id }),
    db.insert(conventions).values(programming.conventions).onConflictDoNothing({ target: conventions.id }),
    db.insert(eventReports).values(impact.reports).onConflictDoNothing({ target: eventReports.id }),
    db.insert(ragDocuments).values([...impact.documents, ...iftDocuments]).onConflictDoNothing({ target: ragDocuments.id }),
    db.insert(auditLogs).values({
      id: "demo-audit-initialisation", actorId: demoIds.admin, actorRole: "admin_institut",
      action: "initialisation_demonstration", entityType: "jeu_demonstration", entityId: "ift-hackathon",
      details: { demonstration: true, communities: 5, events: 6, conventions: 3, reports: 3 },
    }).onConflictDoNothing({ target: auditLogs.id }),
    db.insert(auditLogs).values({
      id: "audit-ift-programmation-decembre-2026", actorId: demoIds.admin, actorRole: "admin_institut",
      action: "initialisation_programmation_ift", entityType: "event",
      details: { events: 3, timezone: "Africa/Lome", ragValidationPending: true },
    }).onConflictDoNothing({ target: auditLogs.id }),
  ]);
  const [storedEvents, storedDocuments] = await Promise.all([
    db.select({ id: events.id }).from(events).where(inArray(events.id, iftEvents.map((event) => event.id!))),
    db.select({ id: ragDocuments.id }).from(ragDocuments).where(inArray(ragDocuments.id, iftDocuments.map((document) => document.id!))),
  ]);
  if (storedEvents.length !== 3 || storedDocuments.length !== 3) {
    throw new SeedConfigurationError("Contrôle après seed : programmation IFT ou résumés RAG incomplets.");
  }
  console.info("Seed IFT réussi : 3 événements de décembre 2026 et 3 résumés RAG vérifiés ; données existantes conservées.");
}

class SeedConfigurationError extends Error {
  override name = "SeedConfigurationError";
}

function safeDiagnostic(error: unknown): string {
  if (error instanceof SeedConfigurationError) return `${error.name} : ${error.message}`;
  // Drizzle enveloppe l'erreur PostgreSQL dans cause avec la requête et ses paramètres.
  // Ne jamais afficher l'enveloppe, detail, stack ni l'objet erreur brut.
  const visited = new Set<object>();
  let current: unknown = error;
  let diagnostic = "Erreur inconnue (détails sensibles masqués)";
  while (current instanceof Error && !visited.has(current)) {
    visited.add(current);
    const name = /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(current.name) ? current.name : "Error";
    const code = "code" in current && typeof current.code === "string"
      && /^[a-zA-Z0-9_]{1,40}$/.test(current.code) ? ` [${current.code}]` : "";
    let message = current.message;
    for (const value of Object.values(process.env)) {
      if (value && value.length >= 4) message = message.split(value).join("[masqué]");
    }
    message = message
      .split(/\r?\n|\b(?:params|parameters|query)\s*:/i)[0]
      .replace(/(?:postgres(?:ql)?|https?):\/\/[^\s]+/gi, "[connexion masquée]")
      .replace(/'(?:[^']|'')*'/g, "'[valeur masquée]'")
      .replace(/\b(?:password|secret|token)\s*[=:]\s*\S+/gi, "[secret masqué]")
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .slice(0, 300);
    diagnostic = `${name}${code} : ${message}`;
    current = current.cause;
  }
  return diagnostic;
}

seed().catch((error: unknown) => {
  console.error(`Échec du seed IFT — ${safeDiagnostic(error)}`);
  process.exitCode = 1;
});
