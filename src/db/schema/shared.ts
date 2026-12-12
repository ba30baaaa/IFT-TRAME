import { text, timestamp } from "drizzle-orm/pg-core";

export const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
export const instant = (name: string) => timestamp(name, { withTimezone: true });
export const timestamps = () => ({
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});
