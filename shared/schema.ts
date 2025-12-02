import { sql } from "drizzle-orm";
import { pgTable, text, varchar, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const moods = pgTable("moods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: date("date").notNull().unique(),
  mood: varchar("mood", { length: 20 }).notNull(),
  journalEntry: text("journal_entry"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertMoodSchema = createInsertSchema(moods).pick({
  date: true,
  mood: true,
  journalEntry: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertMood = z.infer<typeof insertMoodSchema>;
export type Mood = typeof moods.$inferSelect;

// Analytics Types
export type TimeFrame = "week" | "month" | "year" | "all";

export interface AnalyticsStats {
  currentStreak: number;
  longestStreak: number;
  totalEntries: number;
  completionPercentage: number;
  expectedDays: number;
}

export interface DayEntry {
  date: string;
  mood: string | null;
  hasEntry: boolean;
}

export interface MonthSummary {
  month: number;
  year: number;
  totalDays: number;
  entriesCount: number;
  moods: string[];
}

export interface AnalyticsResponse {
  range: TimeFrame;
  referenceDate: string;
  stats: AnalyticsStats;
  dayEntries: DayEntry[];
  monthSummaries: MonthSummary[];
  availableYears: number[];
}

export interface WrappedInsight {
  id: string;
  title: string;
  value: string;
  description: string;
  category: "streak" | "frequency" | "mood" | "milestone" | "pattern";
}

export interface WrappedResponse {
  insights: WrappedInsight[];
  year: number;
}
