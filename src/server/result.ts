import "server-only";
import { z } from "zod";

export class BusinessError extends Error {
  constructor(public readonly code: string, message: string) { super(message); }
}
export type Result<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

export async function result<T>(work: () => Promise<T>): Promise<Result<T>> {
  try { return { ok: true, data: await work() }; }
  catch (error: unknown) {
    if (error instanceof BusinessError) return { ok: false, error: { code: error.code, message: error.message } };
    if (error instanceof z.ZodError) return { ok: false, error: { code: "VALIDATION", message: "Données invalides. Vérifiez les champs obligatoires, les totaux et les dates." } };
    // Ne pas renvoyer les requêtes SQL, paramètres, documents ou secrets.
    return { ok: false, error: { code: "INTERNAL", message: "Opération impossible. Réessayez ou contactez l'administration." } };
  }
}

export function requireFound<T>(value: T | undefined): T {
  if (!value) throw new BusinessError("NOT_FOUND", "Élément introuvable ou accès interdit.");
  return value;
}
