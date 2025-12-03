import { sql } from "drizzle-orm";
import { pgTable, text, varchar, date, boolean, timestamp, index, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name"),
  dateRegistered: timestamp("date_registered").notNull().defaultNow(),
  emailConfirmed: boolean("email_confirmed").notNull().default(false),
  colorPreference: varchar("color_preference", { length: 50 }).default("cosmic"),
  // Daily greeting cache
  lastGreetingDate: date("last_greeting_date"),
  cachedGreeting: text("cached_greeting"),
});

export const emailTokens = pgTable("email_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  type: varchar("type", { length: 20 }).notNull(), // "confirmation" or "password_reset"
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const moods = pgTable("moods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  mood: varchar("mood", { length: 20 }).notNull(),
  journalEntry: text("journal_entry"),
  memeUrl: text("meme_url"), // Cached meme URL to avoid repeated API calls
}, (table) => ({
  userDateIdx: index("user_date_idx").on(table.userId, table.date),
  userDateUnique: unique("user_date_unique").on(table.userId, table.date),
}));

// Password validation schema
const passwordSchema = z.string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[!@#$%^&*(),.?":{}|<>]/, "Password must contain at least one special character (!@#$%^&*(),.?\":{}|<>)");

// Email validation schema
const emailSchema = z.string()
  .email("Please enter a valid email address");

// Signup schema with validation
export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

// Login schema
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(false),
});

// Change password schema
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Reset password schema
export const resetPasswordSchema = z.object({
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Name update schema
export const updateNameSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  password: true,
});

// Client-facing mood insert schema (userId injected server-side)
export const insertMoodSchema = createInsertSchema(moods).pick({
  date: true,
  mood: true,
  journalEntry: true,
});

// Internal schema with userId and memeUrl for server-side use
export const internalInsertMoodSchema = createInsertSchema(moods).pick({
  date: true,
  mood: true,
  journalEntry: true,
  userId: true,
  memeUrl: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertMood = z.infer<typeof insertMoodSchema>;
export type InternalInsertMood = z.infer<typeof internalInsertMoodSchema>;
export type Mood = typeof moods.$inferSelect;

export type EmailToken = typeof emailTokens.$inferSelect;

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
