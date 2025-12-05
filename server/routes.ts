import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertMoodSchema,
  internalInsertMoodSchema, 
  type TimeFrame, 
  signupSchema, 
  loginSchema, 
  changePasswordSchema, 
  resetPasswordSchema,
  updateNameSchema,
  type User
} from "@shared/schema";
import { z } from "zod";
import { generateMoodFromJournal } from "./services/openai";
import { sendConfirmationEmail, sendPasswordResetEmail } from "./services/email";
import { generateGreeting } from "./services/greeting";
import session from "express-session";
import pgSession from "connect-pg-simple";
import { Pool } from "pg";

// Extend session with user
declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

interface ApiLeagueMeme {
  url: string;
  type: string;
  description?: string;
  width?: number;
  height?: number;
}

interface ApiLeagueResponse {
  memes: ApiLeagueMeme[];
  available?: number;
}

// Helper function to fetch and select a meme URL from API League
async function fetchMemeUrl(moodText: string, dateStr: string): Promise<string | null> {
  try {
    const apiKey = process.env.APILEAGUE_API_KEY;
    if (!apiKey) {
      console.error("API League API key not configured");
      return null;
    }
    
    const url = `https://api.apileague.com/search-memes?keywords=${encodeURIComponent(moodText)}&number=20&media-type=image`;
    
    const response = await fetch(url, {
      headers: {
        "x-api-key": apiKey
      }
    });
    
    if (!response.ok) {
      console.error("API League error:", response.status, await response.text());
      return null;
    }
    
    const data = await response.json() as ApiLeagueResponse;
    const memes = data.memes || [];
    const imageMemes = memes.filter(m => m.type && m.type.startsWith("image"));
    
    if (imageMemes.length > 0) {
      // Use a deterministic selection based on date and mood
      let hash = 0;
      const str = dateStr + moodText;
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      const index = Math.abs(hash) % imageMemes.length;
      return imageMemes[index].url;
    }
    
    return null;
  } catch (error) {
    console.error("Error fetching meme:", error);
    return null;
  }
}

const analyticsQuerySchema = z.object({
  range: z.enum(["week", "month", "year", "all"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  year: z.string().regex(/^\d{4}$/).optional()
});

// Middleware to check if user is authenticated
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Set up session middleware with PostgreSQL store
  const PgStore = pgSession(session);
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  app.use(session({
    store: new PgStore({
      pool,
      tableName: 'user_sessions',
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET || 'trippy-moods-secret-key-change-me',
    resave: false,
    saveUninitialized: false,
    proxy: true, // Trust the reverse proxy (Replit's infrastructure)
    cookie: {
      secure: 'auto', // Auto-detect based on X-Forwarded-Proto header
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000, // Default 1 day
    }
  }));

  // ==================== AUTH ROUTES ====================

  // Get current user
  app.get("/api/auth/me", async (req, res) => {
    try {
      if (!req.session.userId) {
        res.status(401).json({ message: "Not authenticated" });
        return;
      }
      
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        req.session.destroy(() => {});
        res.status(401).json({ message: "User not found" });
        return;
      }
      
      // Don't send password to client
      const { password, ...safeUser } = user;
      
      // Get greeting for dashboard
      let greeting = "";
      if (user.name) {
        const today = new Date().toISOString().split('T')[0];
        if (user.lastGreetingDate === today && user.cachedGreeting) {
          greeting = user.cachedGreeting;
        } else {
          greeting = await generateGreeting(user.name);
          await storage.updateUser(user.id, {
            lastGreetingDate: today,
            cachedGreeting: greeting
          });
        }
      }
      
      res.json({ user: safeUser, greeting });
    } catch (error) {
      console.error("Error getting current user:", error);
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  // Signup
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const parsed = signupSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: parsed.error.errors.map(e => ({ field: e.path[0], message: e.message }))
        });
        return;
      }
      
      const { email, password } = parsed.data;
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        res.status(409).json({ message: "An account with this email already exists" });
        return;
      }
      
      // Create user
      const user = await storage.createUser(email, password);
      
      // Create confirmation token
      const token = await storage.createEmailToken(user.id, 'confirmation');
      
      // Send confirmation email
      const emailSent = await sendConfirmationEmail(email, token);
      if (!emailSent) {
        console.error("Failed to send confirmation email to", email);
      }
      
      // Set session
      req.session.userId = user.id;
      
      const { password: _, ...safeUser } = user;
      res.status(201).json({ user: safeUser, emailSent });
    } catch (error) {
      console.error("Error signing up:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: parsed.error.errors.map(e => ({ field: e.path[0], message: e.message }))
        });
        return;
      }
      
      const { email, password, rememberMe } = parsed.data;
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        res.status(401).json({ message: "Invalid email or password" });
        return;
      }
      
      const isValidPassword = await storage.verifyPassword(user, password);
      if (!isValidPassword) {
        res.status(401).json({ message: "Invalid email or password" });
        return;
      }
      
      // Set session with remember me
      req.session.userId = user.id;
      if (rememberMe) {
        req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
      }
      
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      console.error("Error logging in:", error);
      res.status(500).json({ message: "Failed to log in" });
    }
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Error destroying session:", err);
        res.status(500).json({ message: "Failed to log out" });
        return;
      }
      res.clearCookie('connect.sid');
      res.json({ message: "Logged out successfully" });
    });
  });

  // Resend confirmation email
  app.post("/api/auth/resend-confirmation", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      if (user.emailConfirmed) {
        res.status(400).json({ message: "Email already confirmed" });
        return;
      }
      
      // Create new confirmation token
      const token = await storage.createEmailToken(user.id, 'confirmation');
      
      // Send confirmation email
      const emailSent = await sendConfirmationEmail(user.email, token);
      if (!emailSent) {
        res.status(500).json({ message: "Failed to send confirmation email" });
        return;
      }
      
      res.json({ message: "Confirmation email sent" });
    } catch (error) {
      console.error("Error resending confirmation:", error);
      res.status(500).json({ message: "Failed to resend confirmation email" });
    }
  });

  // Confirm email
  app.post("/api/auth/confirm-email", async (req, res) => {
    try {
      const { token } = req.body;
      if (!token) {
        res.status(400).json({ message: "Token is required" });
        return;
      }
      
      const emailToken = await storage.getEmailToken(token);
      if (!emailToken) {
        res.status(400).json({ message: "Invalid or expired token" });
        return;
      }
      
      if (emailToken.type !== 'confirmation') {
        res.status(400).json({ message: "Invalid token type" });
        return;
      }
      
      if (new Date() > emailToken.expiresAt) {
        await storage.deleteEmailToken(token);
        res.status(400).json({ message: "Token has expired" });
        return;
      }
      
      // Confirm the user's email
      await storage.updateUser(emailToken.userId, { emailConfirmed: true });
      
      // Delete the token
      await storage.deleteEmailToken(token);
      
      // Set session for the user and explicitly save it before responding
      req.session.userId = emailToken.userId;
      
      // Explicitly save the session to ensure cookie is set
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      const user = await storage.getUser(emailToken.userId);
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser, message: "Email confirmed successfully" });
    } catch (error) {
      console.error("Error confirming email:", error);
      res.status(500).json({ message: "Failed to confirm email" });
    }
  });

  // Set user name (after email confirmation)
  app.post("/api/auth/set-name", requireAuth, async (req, res) => {
    try {
      const parsed = updateNameSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: parsed.error.errors.map(e => ({ field: e.path[0], message: e.message }))
        });
        return;
      }
      
      const newName = parsed.data.name;
      
      // Generate a fresh greeting with the new name and cache it
      const today = new Date().toISOString().split('T')[0];
      const greeting = await generateGreeting(newName);
      
      const user = await storage.updateUser(req.session.userId!, { 
        name: newName,
        lastGreetingDate: today,
        cachedGreeting: greeting
      });
      
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser, greeting });
    } catch (error) {
      console.error("Error setting name:", error);
      res.status(500).json({ message: "Failed to update name" });
    }
  });

  // Forgot password - request reset
  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        res.status(400).json({ message: "Email is required" });
        return;
      }
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        // Don't reveal if email exists
        res.json({ message: "If an account exists with this email, a password reset link has been sent" });
        return;
      }
      
      // Create reset token
      const token = await storage.createEmailToken(user.id, 'password_reset');
      
      // Send reset email
      await sendPasswordResetEmail(email, token);
      
      res.json({ message: "If an account exists with this email, a password reset link has been sent" });
    } catch (error) {
      console.error("Error with forgot password:", error);
      res.status(500).json({ message: "Failed to process request" });
    }
  });

  // Reset password
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, newPassword, confirmPassword } = req.body;
      
      // Validate passwords
      const parsed = resetPasswordSchema.safeParse({ newPassword, confirmPassword });
      if (!parsed.success) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: parsed.error.errors.map(e => ({ field: e.path[0], message: e.message }))
        });
        return;
      }
      
      const emailToken = await storage.getEmailToken(token);
      if (!emailToken) {
        res.status(400).json({ message: "Invalid or expired token" });
        return;
      }
      
      if (emailToken.type !== 'password_reset') {
        res.status(400).json({ message: "Invalid token type" });
        return;
      }
      
      if (new Date() > emailToken.expiresAt) {
        await storage.deleteEmailToken(token);
        res.status(400).json({ message: "Token has expired" });
        return;
      }
      
      // Hash new password and update
      const hashedPassword = await storage.hashPassword(newPassword);
      await storage.updateUser(emailToken.userId, { password: hashedPassword });
      
      // Delete the token
      await storage.deleteEmailToken(token);
      
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error("Error resetting password:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Change password (authenticated)
  app.post("/api/auth/change-password", requireAuth, async (req, res) => {
    try {
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: parsed.error.errors.map(e => ({ field: e.path[0], message: e.message }))
        });
        return;
      }
      
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      // Verify current password
      const isValidPassword = await storage.verifyPassword(user, parsed.data.currentPassword);
      if (!isValidPassword) {
        res.status(401).json({ message: "Current password is incorrect" });
        return;
      }
      
      // Hash new password and update
      const hashedPassword = await storage.hashPassword(parsed.data.newPassword);
      await storage.updateUser(user.id, { password: hashedPassword });
      
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // Delete account
  app.delete("/api/auth/delete-account", requireAuth, async (req, res) => {
    try {
      const { password } = req.body;
      if (!password) {
        res.status(400).json({ message: "Password is required to delete account" });
        return;
      }
      
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      // Verify password
      const isValidPassword = await storage.verifyPassword(user, password);
      if (!isValidPassword) {
        res.status(401).json({ message: "Password is incorrect" });
        return;
      }
      
      // Delete user (cascades to moods and tokens)
      await storage.deleteUser(user.id);
      
      // Destroy session
      req.session.destroy(() => {});
      res.clearCookie('connect.sid');
      
      res.json({ message: "Account deleted successfully" });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // Update color preference
  app.patch("/api/auth/color-preference", requireAuth, async (req, res) => {
    try {
      const { colorPreference } = req.body;
      if (!colorPreference || typeof colorPreference !== 'string') {
        res.status(400).json({ message: "Color preference is required" });
        return;
      }
      
      const user = await storage.updateUser(req.session.userId!, { colorPreference });
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) {
      console.error("Error updating color preference:", error);
      res.status(500).json({ message: "Failed to update color preference" });
    }
  });

  // ==================== MOOD ROUTES (Protected) ====================

  // Analytics endpoints
  app.get("/api/analytics", requireAuth, async (req, res) => {
    try {
      const parsed = analyticsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ message: "Invalid query parameters", errors: parsed.error.errors });
        return;
      }
      
      const { range, date, year } = parsed.data;
      const analytics = await storage.getAnalytics(
        range as TimeFrame,
        date,
        req.session.userId!,
        year ? parseInt(year) : undefined
      );
      res.json(analytics);
    } catch (error) {
      console.error("Error getting analytics:", error);
      res.status(500).json({ message: "Failed to get analytics" });
    }
  });

  app.get("/api/analytics/wrapped", requireAuth, async (req, res) => {
    try {
      const yearParam = req.query.year;
      if (!yearParam || typeof yearParam !== "string" || !/^\d{4}$/.test(yearParam)) {
        res.status(400).json({ message: "Year parameter is required (YYYY format)" });
        return;
      }
      
      const wrapped = await storage.getWrappedInsights(parseInt(yearParam), req.session.userId!);
      res.json(wrapped);
    } catch (error) {
      console.error("Error getting wrapped insights:", error);
      res.status(500).json({ message: "Failed to get wrapped insights" });
    }
  });

  // Meme search endpoint (doesn't require auth - used on landing page previews too)
  app.get("/api/memes/:mood", async (req, res) => {
    try {
      const { mood } = req.params;
      const apiKey = process.env.APILEAGUE_API_KEY;
      
      if (!apiKey) {
        res.status(500).json({ message: "API League API key not configured" });
        return;
      }
      
      const url = `https://api.apileague.com/search-memes?keywords=${encodeURIComponent(mood)}&number=20&media-type=image`;
      
      const response = await fetch(url, {
        headers: {
          "x-api-key": apiKey
        }
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("API League error:", response.status, errorText);
        
        // Check for rate limit (402 - daily points limit reached)
        if (response.status === 402) {
          res.status(402).json({ 
            message: "API League daily limit reached",
            code: "RATE_LIMIT_EXCEEDED"
          });
          return;
        }
        
        res.status(response.status).json({ message: "Failed to fetch memes from API League" });
        return;
      }
      
      const data = await response.json() as ApiLeagueResponse;
      res.json({ memes: data.memes || [] });
    } catch (error) {
      console.error("Error fetching memes:", error);
      res.status(500).json({ message: "Failed to fetch memes" });
    }
  });

  app.get("/api/moods/:date", requireAuth, async (req, res) => {
    try {
      const { date } = req.params;
      const mood = await storage.getMoodByDate(date, req.session.userId!);
      if (mood) {
        res.json(mood);
      } else {
        res.status(404).json({ message: "No mood found for this date" });
      }
    } catch (error) {
      console.error("Error getting mood:", error);
      res.status(500).json({ message: "Failed to get mood" });
    }
  });

  app.post("/api/moods", requireAuth, async (req, res) => {
    try {
      // Validate client data first (without userId)
      const clientData = insertMoodSchema.parse(req.body);
      
      // Then create internal data with userId injected server-side
      const moodData = { ...clientData, userId: req.session.userId! };
      const validatedData = internalInsertMoodSchema.parse(moodData);
      
      const existingMood = await storage.getMoodByDate(validatedData.date, req.session.userId!);
      if (existingMood) {
        res.status(409).json({ message: "Mood already exists for this date" });
        return;
      }
      
      // Fetch and cache meme URL for this mood
      const memeUrl = await fetchMemeUrl(validatedData.mood, validatedData.date);
      const moodWithMeme = { ...validatedData, memeUrl };
      
      const mood = await storage.createMood(moodWithMeme);
      res.status(201).json(mood);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid mood data", errors: error.errors });
        return;
      }
      res.status(500).json({ message: "Failed to create mood" });
    }
  });

  // Generate mood from journal entry using OpenAI (requires auth)
  app.post("/api/moods/generate-mood", requireAuth, async (req, res) => {
    try {
      const { journalEntry } = req.body;
      if (!journalEntry || typeof journalEntry !== "string") {
        res.status(400).json({ message: "Journal entry is required" });
        return;
      }
      if (journalEntry.length > 2056) {
        res.status(400).json({ message: "Journal entry must be 2056 characters or less" });
        return;
      }
      
      const mood = await generateMoodFromJournal(journalEntry);
      res.json({ mood });
    } catch (error) {
      console.error("Error generating mood:", error);
      res.status(500).json({ message: "Failed to generate mood from journal entry" });
    }
  });

  app.patch("/api/moods/:date", requireAuth, async (req, res) => {
    try {
      const { date } = req.params;
      const { mood, journalEntry } = req.body;
      
      // Validate mood if provided
      if (mood !== undefined) {
        if (typeof mood !== "string" || mood.length > 20) {
          res.status(400).json({ message: "Invalid mood value (max 20 characters)" });
          return;
        }
      }
      
      // Validate journalEntry if provided
      if (journalEntry !== undefined && journalEntry !== null) {
        if (typeof journalEntry !== "string" || journalEntry.length > 2056) {
          res.status(400).json({ message: "Invalid journal entry (max 2056 characters)" });
          return;
        }
      }
      
      // Build updates object
      const updates: { mood?: string; journalEntry?: string | null; memeUrl?: string | null } = {};
      
      if (journalEntry !== undefined) {
        updates.journalEntry = journalEntry;
      }
      
      // Only fetch new meme if mood is changing
      if (mood !== undefined) {
        updates.mood = mood;
        // Fetch new meme for the new mood
        const memeUrl = await fetchMemeUrl(mood, date);
        updates.memeUrl = memeUrl;
      }
      
      const updatedMood = await storage.updateMood(date, req.session.userId!, updates);
      if (updatedMood) {
        res.json(updatedMood);
      } else {
        res.status(404).json({ message: "No mood found for this date" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to update mood" });
    }
  });

  app.delete("/api/moods/:date", requireAuth, async (req, res) => {
    try {
      const { date } = req.params;
      const deleted = await storage.deleteMood(date, req.session.userId!);
      if (deleted) {
        res.json({ message: "Mood deleted successfully" });
      } else {
        res.status(404).json({ message: "No mood found for this date" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete mood" });
    }
  });

  // ==================== DEV-ONLY TEST ROUTES ====================
  // These endpoints are only available in development mode for automated testing
  // They allow the test agent to create properly authenticated users without
  // dealing with bcrypt hash mismatches from direct DB seeding

  if (process.env.NODE_ENV !== 'production') {
    const testBootstrapSchema = z.object({
      email: z.string().email(),
      password: z.string().min(8),
      name: z.string().optional(),
      colorPreference: z.string().optional(),
    });

    // Bootstrap a test user with proper password hashing and auto-confirmed email
    // This uses the same code paths as real signup/confirmation, ensuring hashes work
    app.post("/api/test/bootstrap-user", async (req, res) => {
      try {
        const parsed = testBootstrapSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ 
            message: "Validation error", 
            errors: parsed.error.errors 
          });
          return;
        }

        const { email, password, name, colorPreference } = parsed.data;

        // Check if user already exists - if so, delete them first for a clean slate
        const existingUser = await storage.getUserByEmail(email);
        if (existingUser) {
          await storage.deleteUser(existingUser.id);
        }

        // Create user with proper password hashing (same as real signup)
        const user = await storage.createUser(email, password);

        // Auto-confirm email (skipping the email flow for tests)
        await storage.updateUser(user.id, { 
          emailConfirmed: true,
          name: name || null,
          colorPreference: colorPreference || 'cosmic'
        });

        // Set session (auto-login the test user)
        req.session.userId = user.id;

        // Explicitly save session before responding
        await new Promise<void>((resolve, reject) => {
          req.session.save((err) => {
            if (err) reject(err);
            else resolve();
          });
        });

        // Get the updated user
        const confirmedUser = await storage.getUser(user.id);
        if (!confirmedUser) {
          res.status(500).json({ message: "Failed to retrieve created user" });
          return;
        }

        const { password: _, ...safeUser } = confirmedUser;
        res.status(201).json({ 
          user: safeUser,
          message: "Test user created and authenticated successfully"
        });
      } catch (error) {
        console.error("Error bootstrapping test user:", error);
        res.status(500).json({ message: "Failed to bootstrap test user" });
      }
    });

    // Cleanup endpoint - delete a test user by email
    app.delete("/api/test/cleanup-user", async (req, res) => {
      try {
        const { email } = req.body;
        if (!email) {
          res.status(400).json({ message: "Email is required" });
          return;
        }

        const user = await storage.getUserByEmail(email);
        if (!user) {
          res.status(404).json({ message: "User not found" });
          return;
        }

        await storage.deleteUser(user.id);
        res.json({ message: "Test user deleted successfully" });
      } catch (error) {
        console.error("Error cleaning up test user:", error);
        res.status(500).json({ message: "Failed to cleanup test user" });
      }
    });

    console.log("🧪 Dev-only test endpoints enabled: /api/test/bootstrap-user, /api/test/cleanup-user");
  }

  return httpServer;
}
