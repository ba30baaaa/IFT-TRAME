import { z } from "zod";

export const roles = ["admin_institut", "responsable_communaute", "visiteur_public"] as const;
export const roleSchema = z.enum(roles);
export type Role = z.infer<typeof roleSchema>;
export const identifier = z.string().trim().min(1).max(200);
export const shortText = z.string().trim().min(1).max(200);
export const narrative = z.string().trim().max(10000);
export const count = z.number().int().min(0).max(2147483647);
export const webUrl = z.url().max(2048).refine((value) => /^https?:\/\//i.test(value), "URL HTTP(S) requise.");
export const slug = z.string().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const period = { startDate: z.coerce.date(), endDate: z.coerce.date() };
