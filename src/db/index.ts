import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Module exclusivement serveur : ne jamais importer depuis un composant client.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL est requise pour accéder à la base.");

export const db = drizzle(neon(url), { schema });
