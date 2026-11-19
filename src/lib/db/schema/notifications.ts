import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgTable, text, time, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { user } from "./auth";

/**
 * One row per user: which reminders to push and when, in the user's own local
 * time (profile.timezone). A null time means that reminder is off.
 */
export const notificationPreference = pgTable(
  "notification_preference",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    pushEnabled: boolean("push_enabled").notNull().default(false),
    breakfastTime: time("breakfast_time"),
    lunchTime: time("lunch_time"),
    dinnerTime: time("dinner_time"),
    workoutReminder: boolean("workout_reminder").notNull().default(true),
    workoutMinutesBefore: integer("workout_minutes_before").notNull().default(30),
    eveningCheck: boolean("evening_check").notNull().default(true),
    eveningTime: time("evening_time").default("20:30"),
    quietFrom: time("quiet_from"),
    quietTo: time("quiet_to"),
    maxPerDay: integer("max_per_day").notNull().default(4),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("notification_preference_minutes_range", sql`${t.workoutMinutesBefore} BETWEEN 0 AND 240`),
    check("notification_preference_max_range", sql`${t.maxPerDay} BETWEEN 1 AND 12`),
  ],
);

/** One Web Push subscription per device (the endpoint is unique). */
export const pushSubscription = pgTable(
  "push_subscription",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
    failureCount: integer("failure_count").notNull().default(0),
  },
  (t) => [uniqueIndex("push_subscription_endpoint_uq").on(t.endpoint), index("push_subscription_user_idx").on(t.userId)],
);

/** Which reminder went out on which local day, so the cron never sends one twice. */
export const notificationLog = pgTable(
  "notification_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    localDate: date("local_date").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("notification_log_user_kind_date_uq").on(t.userId, t.kind, t.localDate)],
);

export type NotificationPreference = typeof notificationPreference.$inferSelect;
export type PushSubscriptionRow = typeof pushSubscription.$inferSelect;
