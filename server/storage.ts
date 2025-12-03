import { 
  type User, type InsertUser, type Mood, type InternalInsertMood, moods, users, emailTokens,
  type TimeFrame, type AnalyticsResponse, type AnalyticsStats,
  type DayEntry, type MonthSummary, type WrappedInsight, type WrappedResponse,
  type EmailToken
} from "@shared/schema";
import { randomUUID, randomBytes } from "crypto";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq, gte, lte, and, sql as drizzleSql, asc, desc, isNull } from "drizzle-orm";
import bcrypt from "bcrypt";

const sqlClient = neon(process.env.DATABASE_URL!);
const db = drizzle(sqlClient);

const SALT_ROUNDS = 10;

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(email: string, password: string): Promise<User>;
  updateUser(id: string, updates: Partial<Pick<User, 'name' | 'emailConfirmed' | 'colorPreference' | 'password' | 'lastGreetingDate' | 'cachedGreeting'>>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  verifyPassword(user: User, password: string): Promise<boolean>;
  hashPassword(password: string): Promise<string>;
  
  // Email tokens
  createEmailToken(userId: string, type: 'confirmation' | 'password_reset'): Promise<string>;
  getEmailToken(token: string): Promise<EmailToken | undefined>;
  deleteEmailToken(token: string): Promise<boolean>;
  deleteUserTokens(userId: string, type?: 'confirmation' | 'password_reset'): Promise<void>;
  
  // Mood management (now user-specific)
  getMoodByDate(date: string, userId?: string): Promise<Mood | undefined>;
  createMood(mood: InternalInsertMood): Promise<Mood>;
  updateMood(date: string, userId: string, updates: { mood?: string; journalEntry?: string | null; memeUrl?: string | null }): Promise<Mood | undefined>;
  deleteMood(date: string, userId: string): Promise<boolean>;
  
  // Analytics (now user-specific)
  getAnalytics(range: TimeFrame, referenceDate: string, userId: string, year?: number): Promise<AnalyticsResponse>;
  getWrappedInsights(year: number, userId: string): Promise<WrappedResponse>;
}

export class MemStorage implements IStorage {
  constructor() {}

  // User management
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    return result[0];
  }

  async createUser(email: string, password: string): Promise<User> {
    const hashedPassword = await this.hashPassword(password);
    const result = await db.insert(users).values({
      email: email.toLowerCase(),
      password: hashedPassword,
      emailConfirmed: false,
      colorPreference: 'cosmic',
    }).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<Pick<User, 'name' | 'emailConfirmed' | 'colorPreference' | 'password' | 'lastGreetingDate' | 'cachedGreeting'>>): Promise<User | undefined> {
    const result = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return result[0];
  }

  async deleteUser(id: string): Promise<boolean> {
    // This will cascade delete moods and email tokens due to foreign key constraints
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  async verifyPassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  // Email tokens
  async createEmailToken(userId: string, type: 'confirmation' | 'password_reset'): Promise<string> {
    // Delete existing tokens of this type for the user
    await this.deleteUserTokens(userId, type);
    
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
    
    await db.insert(emailTokens).values({
      userId,
      token,
      type,
      expiresAt,
    });
    
    return token;
  }

  async getEmailToken(token: string): Promise<EmailToken | undefined> {
    const result = await db.select().from(emailTokens).where(eq(emailTokens.token, token)).limit(1);
    return result[0];
  }

  async deleteEmailToken(token: string): Promise<boolean> {
    const result = await db.delete(emailTokens).where(eq(emailTokens.token, token)).returning();
    return result.length > 0;
  }

  async deleteUserTokens(userId: string, type?: 'confirmation' | 'password_reset'): Promise<void> {
    if (type) {
      await db.delete(emailTokens).where(and(eq(emailTokens.userId, userId), eq(emailTokens.type, type)));
    } else {
      await db.delete(emailTokens).where(eq(emailTokens.userId, userId));
    }
  }

  // Mood management
  async getMoodByDate(date: string, userId?: string): Promise<Mood | undefined> {
    if (userId) {
      const result = await db.select().from(moods).where(and(eq(moods.date, date), eq(moods.userId, userId))).limit(1);
      return result[0];
    } else {
      // For legacy data without userId (will be migrated later)
      const result = await db.select().from(moods).where(and(eq(moods.date, date), isNull(moods.userId))).limit(1);
      return result[0];
    }
  }

  async createMood(insertMood: InternalInsertMood): Promise<Mood> {
    const result = await db.insert(moods).values(insertMood).returning();
    return result[0];
  }

  async updateMood(date: string, userId: string, updates: { mood?: string; journalEntry?: string | null; memeUrl?: string | null }): Promise<Mood | undefined> {
    const updateData: Partial<{ mood: string; journalEntry: string | null; memeUrl: string | null }> = {};
    if (updates.mood !== undefined) {
      updateData.mood = updates.mood;
    }
    if (updates.journalEntry !== undefined) {
      updateData.journalEntry = updates.journalEntry;
    }
    if (updates.memeUrl !== undefined) {
      updateData.memeUrl = updates.memeUrl;
    }
    if (Object.keys(updateData).length === 0) {
      return this.getMoodByDate(date, userId);
    }
    const result = await db.update(moods).set(updateData).where(and(eq(moods.date, date), eq(moods.userId, userId))).returning();
    return result[0];
  }

  async deleteMood(date: string, userId: string): Promise<boolean> {
    const result = await db.delete(moods).where(and(eq(moods.date, date), eq(moods.userId, userId))).returning();
    return result.length > 0;
  }

  async getAnalytics(range: TimeFrame, referenceDate: string, userId: string, year?: number): Promise<AnalyticsResponse> {
    const refDate = new Date(referenceDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Calculate date boundaries based on range
    let startDate: Date;
    let endDate: Date;
    
    switch (range) {
      case "week": {
        // Get Monday of current week
        const dayOfWeek = refDate.getDay();
        const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        startDate = new Date(refDate);
        startDate.setDate(refDate.getDate() + diff);
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
        break;
      }
      case "month": {
        startDate = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
        endDate = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0);
        break;
      }
      case "year": {
        const targetYear = year || refDate.getFullYear();
        startDate = new Date(targetYear, 0, 1);
        endDate = new Date(targetYear, 11, 31);
        break;
      }
      case "all": {
        // Always start from Nov 1, 2024 (app start date)
        startDate = new Date(2024, 10, 1); // Nov 1, 2024
        endDate = today;
        break;
      }
    }
    
    // Don't go beyond today
    if (endDate > today) {
      endDate = today;
    }
    
    const startStr = this.formatDate(startDate);
    const endStr = this.formatDate(endDate);
    
    // Fetch moods in range for this user
    const moodsInRange = await db.select()
      .from(moods)
      .where(and(
        eq(moods.userId, userId),
        gte(moods.date, startStr),
        lte(moods.date, endStr)
      ))
      .orderBy(asc(moods.date));
    
    // Create a map for quick lookup
    const moodMap = new Map(moodsInRange.map(m => [m.date, m.mood]));
    
    // Generate day entries for the range
    const dayEntries: DayEntry[] = [];
    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const dateStr = this.formatDate(currentDate);
      dayEntries.push({
        date: dateStr,
        mood: moodMap.get(dateStr) || null,
        hasEntry: moodMap.has(dateStr)
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // Calculate stats
    const stats = this.calculateStats(dayEntries, today);
    
    // Generate month summaries (for year/all-time views)
    const monthSummaries = this.generateMonthSummaries(moodsInRange, startDate, endDate);
    
    // Get available years for this user
    const allMoodsForYears = await db.select().from(moods).where(eq(moods.userId, userId)).orderBy(asc(moods.date));
    const yearsSet = new Set(allMoodsForYears.map(m => new Date(m.date).getFullYear()));
    const availableYears = Array.from(yearsSet).sort((a, b) => b - a);
    
    return {
      range,
      referenceDate,
      stats,
      dayEntries,
      monthSummaries,
      availableYears
    };
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private calculateStats(dayEntries: DayEntry[], today: Date): AnalyticsStats {
    // Calculate current streak by walking backward from the most recent entry
    // Streak only counts if most recent entry is today or yesterday
    let currentStreak = 0;
    const sortedEntries = [...dayEntries]
      .filter(d => d.hasEntry)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    if (sortedEntries.length > 0) {
      const mostRecentDate = new Date(sortedEntries[0].date);
      const todayStart = new Date(today);
      todayStart.setHours(0, 0, 0, 0);
      mostRecentDate.setHours(0, 0, 0, 0);
      
      const daysSinceLast = Math.round((todayStart.getTime() - mostRecentDate.getTime()) / (1000 * 60 * 60 * 24));
      
      // Only count a current streak if the most recent entry is today (0) or yesterday (1)
      if (daysSinceLast <= 1) {
        let lastDate = mostRecentDate;
        currentStreak = 1;
        
        for (let i = 1; i < sortedEntries.length; i++) {
          const currentDate = new Date(sortedEntries[i].date);
          currentDate.setHours(0, 0, 0, 0);
          const daysDiff = Math.round((lastDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysDiff === 1) {
            currentStreak++;
            lastDate = currentDate;
          } else {
            break;
          }
        }
      }
    }
    
    // Calculate longest streak
    let longestStreak = 0;
    let tempStreak = 0;
    for (const entry of dayEntries) {
      if (entry.hasEntry) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }
    
    const totalEntries = dayEntries.filter(d => d.hasEntry).length;
    const expectedDays = dayEntries.length;
    const completionPercentage = expectedDays > 0 
      ? Math.round((totalEntries / expectedDays) * 100) 
      : 0;
    
    return {
      currentStreak,
      longestStreak,
      totalEntries,
      completionPercentage,
      expectedDays
    };
  }

  private generateMonthSummaries(moodsData: Mood[], startDate: Date, endDate: Date): MonthSummary[] {
    const summaries: MonthSummary[] = [];
    const currentMonth = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    
    while (currentMonth <= endDate) {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth();
      const fullDaysInMonth = new Date(year, month + 1, 0).getDate();
      
      // Calculate actual days to count for this month
      // - For months before startDate's month: count from startDate's day
      // - For the current month (endDate): only count up to endDate's day
      // - For months in between: count full month
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);
      
      let firstDay = 1;
      let lastDay = fullDaysInMonth;
      
      // If this is the start month, begin from startDate's day
      if (year === startDate.getFullYear() && month === startDate.getMonth()) {
        firstDay = startDate.getDate();
      }
      
      // If this is the end month, only count up to endDate's day
      if (year === endDate.getFullYear() && month === endDate.getMonth()) {
        lastDay = endDate.getDate();
      }
      
      const totalDays = lastDay - firstDay + 1;
      
      const monthMoods = moodsData.filter(m => {
        const d = new Date(m.date);
        return d.getFullYear() === year && d.getMonth() === month;
      });
      
      summaries.push({
        month: month + 1,
        year,
        totalDays,
        entriesCount: monthMoods.length,
        moods: monthMoods.map(m => m.mood)
      });
      
      currentMonth.setMonth(currentMonth.getMonth() + 1);
    }
    
    return summaries;
  }

  async getWrappedInsights(year: number, userId: string): Promise<WrappedResponse> {
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;
    
    const yearMoods = await db.select()
      .from(moods)
      .where(and(
        eq(moods.userId, userId),
        gte(moods.date, startDate),
        lte(moods.date, endDate)
      ))
      .orderBy(asc(moods.date));
    
    const insights: WrappedInsight[] = [];
    
    if (yearMoods.length === 0) {
      insights.push({
        id: "no-data",
        title: "No Moods Yet",
        value: "0",
        description: `You haven't logged any moods in ${year} yet. Start tracking to see your insights!`,
        category: "milestone"
      });
      return { insights, year };
    }
    
    // 1. Total moods logged
    insights.push({
      id: "total-moods",
      title: "Moods Logged",
      value: yearMoods.length.toString(),
      description: `You logged your mood ${yearMoods.length} times in ${year}`,
      category: "milestone"
    });
    
    // 2. Most common mood
    const moodCounts = new Map<string, number>();
    yearMoods.forEach(m => {
      moodCounts.set(m.mood, (moodCounts.get(m.mood) || 0) + 1);
    });
    const sortedMoods = Array.from(moodCounts.entries()).sort((a, b) => b[1] - a[1]);
    if (sortedMoods.length > 0) {
      insights.push({
        id: "top-mood",
        title: "Your Top Mood",
        value: sortedMoods[0][0],
        description: `"${sortedMoods[0][0]}" was your most logged mood, appearing ${sortedMoods[0][1]} times`,
        category: "mood"
      });
    }
    
    // 3. Longest streak
    let longestStreak = 0;
    let tempStreak = 0;
    let streakEndDate = "";
    
    for (let i = 0; i < yearMoods.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prevDate = new Date(yearMoods[i - 1].date);
        const currDate = new Date(yearMoods[i].date);
        const diffDays = (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
        
        if (diffDays === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }
      
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
        streakEndDate = yearMoods[i].date;
      }
    }
    
    if (longestStreak > 1) {
      insights.push({
        id: "longest-streak",
        title: "Longest Streak",
        value: `${longestStreak} days`,
        description: `Your best streak was ${longestStreak} consecutive days of mood logging`,
        category: "streak"
      });
    }
    
    // 4. Most active month
    const monthCounts = new Map<number, number>();
    yearMoods.forEach(m => {
      const month = new Date(m.date).getMonth();
      monthCounts.set(month, (monthCounts.get(month) || 0) + 1);
    });
    const monthNames = ["January", "February", "March", "April", "May", "June", 
                        "July", "August", "September", "October", "November", "December"];
    const sortedMonths = Array.from(monthCounts.entries()).sort((a, b) => b[1] - a[1]);
    if (sortedMonths.length > 0) {
      insights.push({
        id: "best-month",
        title: "Most Active Month",
        value: monthNames[sortedMonths[0][0]],
        description: `${monthNames[sortedMonths[0][0]]} was your most consistent month with ${sortedMonths[0][1]} entries`,
        category: "frequency"
      });
    }
    
    // 5. Unique moods
    const uniqueMoods = new Set(yearMoods.map(m => m.mood));
    insights.push({
      id: "unique-moods",
      title: "Mood Variety",
      value: uniqueMoods.size.toString(),
      description: `You expressed ${uniqueMoods.size} different moods throughout the year`,
      category: "pattern"
    });
    
    // 6. First mood of the year
    if (yearMoods.length > 0) {
      const firstMood = yearMoods[0];
      insights.push({
        id: "first-mood",
        title: "First Mood of the Year",
        value: firstMood.mood,
        description: `You kicked off ${year} feeling "${firstMood.mood}" on ${firstMood.date}`,
        category: "milestone"
      });
    }
    
    return { insights, year };
  }
}

export const storage = new MemStorage();
