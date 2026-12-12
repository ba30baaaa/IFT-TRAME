import { z } from "zod";

export const portalSchema = z.enum(["direction", "referent"]);
export type Portal = z.infer<typeof portalSchema>;
