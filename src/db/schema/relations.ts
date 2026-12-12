import { relations } from "drizzle-orm";
import { account, session, user } from "./auth";
import { communities } from "./communities";
import { conventions } from "./conventions";
import { events } from "./events";
import { auditLogs } from "./knowledge";
import { eventReports } from "./reports";

export const userRelations = relations(user, ({ one, many }) => ({
  community: one(communities, { fields: [user.communityId], references: [communities.id] }),
  sessions: many(session),
  accounts: many(account),
  organizedEvents: many(events),
  createdConventions: many(conventions),
  validatedReports: many(eventReports),
  auditLogs: many(auditLogs),
}));
export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));
export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));
export const communitiesRelations = relations(communities, ({ many }) => ({
  users: many(user), events: many(events), conventions: many(conventions), reports: many(eventReports),
}));
export const eventsRelations = relations(events, ({ one }) => ({
  community: one(communities, { fields: [events.communityId], references: [communities.id] }),
  organizer: one(user, { fields: [events.organizerId], references: [user.id] }),
  report: one(eventReports),
}));
export const conventionsRelations = relations(conventions, ({ one }) => ({
  community: one(communities, { fields: [conventions.communityId], references: [communities.id] }),
  creator: one(user, { fields: [conventions.createdById], references: [user.id] }),
}));
export const eventReportsRelations = relations(eventReports, ({ one }) => ({
  event: one(events, { fields: [eventReports.eventId], references: [events.id] }),
  community: one(communities, { fields: [eventReports.communityId], references: [communities.id] }),
  validator: one(user, { fields: [eventReports.validatedById], references: [user.id] }),
}));
export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(user, { fields: [auditLogs.actorId], references: [user.id] }),
}));
