import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMoodSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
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

  app.patch("/api/moods/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const { mood } = req.body;
      if (!mood || typeof mood !== "string" || mood.length > 20) {
        res.status(400).json({ message: "Invalid mood value" });
        return;
      }
      const updatedMood = await storage.updateMood(date, mood);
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
