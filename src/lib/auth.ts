import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { roles } from "./validations/shared";

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("remplacer-")) {
  throw new Error("BETTER_AUTH_SECRET doit être une clé aléatoire réelle d'au moins 32 caractères.");
}
const baseURL = process.env.BETTER_AUTH_URL;
if (!baseURL) throw new Error("BETTER_AUTH_URL est requise.");
let isLocalhostUrl = false;
let validProductionUrl = false;
try {
  const url = new URL(baseURL);
  const withoutCredentials = !url.username && !url.password;
  isLocalhostUrl = !process.env.VERCEL && withoutCredentials && url.protocol === "http:"
    && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  validProductionUrl = withoutCredentials && (url.protocol === "https:" || isLocalhostUrl);
} catch { /* Ne jamais inclure la configuration dans l'erreur. */ }
if (process.env.NODE_ENV === "production" && !validProductionUrl) {
  throw new Error("BETTER_AUTH_URL doit être une URL HTTPS valide sans identifiants en production ; HTTP est réservé à localhost ou 127.0.0.1 hors Vercel.");
}
const originOf = (value: string) => { try { return new URL(value).origin; } catch { return null; } };
const productionOrigins = [...new Set([originOf(baseURL), process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null].filter((origin): origin is string => !!origin))];

export const auth = betterAuth({
  secret, baseURL,
  trustedOrigins: process.env.NODE_ENV !== "production" ? (request) => {
    const origin = request?.headers.get("origin");
    if (!origin) return [];
    try {
      const url = new URL(origin);
      const localIp = /^192\.168\.\d{1,3}\.\d{1,3}$/.test(url.hostname)
        && url.hostname.split(".").every((part) => Number(part) <= 255);
      return url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1" || localIp)
        && url.origin === origin ? [origin] : [];
    } catch { return []; }
  } : productionOrigins,
  advanced: { useSecureCookies: process.env.NODE_ENV === "production" && !isLocalhostUrl },
  database: drizzleAdapter(db, { provider: "pg", schema, transaction: false }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 16 },
  user: {
    additionalFields: {
      role: { type: [...roles], required: false, defaultValue: "visiteur_public", input: false },
      communityId: { type: "string", required: false, input: false },
      consentGiven: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },
  session: { cookieCache: { enabled: false } },
  // Le schéma n'a pas de table rate_limit Better Auth ; ne pas détourner verification.
  rateLimit: { enabled: true, storage: "memory" },
  plugins: [nextCookies()],
});
