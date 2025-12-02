import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMoodSchema, type TimeFrame } from "@shared/schema";
import { z } from "zod";
import { generateMoodFromJournal } from "./services/openai";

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

const analyticsQuerySchema = z.object({
  range: z.enum(["week", "month", "year", "all"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  year: z.string().regex(/^\d{4}$/).optional()
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Analytics endpoints
  app.get("/api/analytics", async (req, res) => {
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
        year ? parseInt(year) : undefined
      );
      res.json(analytics);
    } catch (error) {
      console.error("Error getting analytics:", error);
      res.status(500).json({ message: "Failed to get analytics" });
    }
  });

  app.get("/api/analytics/wrapped", async (req, res) => {
    try {
      const yearParam = req.query.year;
      if (!yearParam || typeof yearParam !== "string" || !/^\d{4}$/.test(yearParam)) {
        res.status(400).json({ message: "Year parameter is required (YYYY format)" });
        return;
      }
      
      const wrapped = await storage.getWrappedInsights(parseInt(yearParam));
      res.json(wrapped);
    } catch (error) {
      console.error("Error getting wrapped insights:", error);
      res.status(500).json({ message: "Failed to get wrapped insights" });
    }
  });

  // Meme search endpoint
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

  app.get("/api/moods/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const mood = await storage.getMoodByDate(date);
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

  app.post("/api/moods", async (req, res) => {
    try {
      const validatedData = insertMoodSchema.parse(req.body);
      const existingMood = await storage.getMoodByDate(validatedData.date);
      if (existingMood) {
        res.status(409).json({ message: "Mood already exists for this date" });
        return;
      }
      const mood = await storage.createMood(validatedData);
      res.status(201).json(mood);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid mood data", errors: error.errors });
        return;
      }
      res.status(500).json({ message: "Failed to create mood" });
    }
  });

  // Generate mood from journal entry using OpenAI
  app.post("/api/moods/generate-mood", async (req, res) => {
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

  app.patch("/api/moods/:date", async (req, res) => {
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
      
      const updatedMood = await storage.updateMood(date, mood, journalEntry);
      if (updatedMood) {
        res.json(updatedMood);
      } else {
        res.status(404).json({ message: "No mood found for this date" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to update mood" });
    }
  });

  app.delete("/api/moods/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const deleted = await storage.deleteMood(date);
      if (deleted) {
        res.json({ message: "Mood deleted successfully" });
      } else {
        res.status(404).json({ message: "No mood found for this date" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete mood" });
    }
  });

  return httpServer;
}
