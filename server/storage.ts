import { type User, type InsertUser, type Mood, type InsertMood, moods } from "@shared/schema";
import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getMoodByDate(date: string): Promise<Mood | undefined>;
  createMood(mood: InsertMood): Promise<Mood>;
  updateMood(date: string, mood: string): Promise<Mood | undefined>;
  deleteMood(date: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;

  constructor() {
    this.users = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getMoodByDate(date: string): Promise<Mood | undefined> {
    const result = await db.select().from(moods).where(eq(moods.date, date)).limit(1);
    return result[0];
  }

  async createMood(insertMood: InsertMood): Promise<Mood> {
    const result = await db.insert(moods).values(insertMood).returning();
    return result[0];
  }

  async updateMood(date: string, mood: string): Promise<Mood | undefined> {
    const result = await db.update(moods).set({ mood }).where(eq(moods.date, date)).returning();
    return result[0];
  }

  async deleteMood(date: string): Promise<boolean> {
    const result = await db.delete(moods).where(eq(moods.date, date)).returning();
    return result.length > 0;
  }
}

export const storage = new MemStorage();
