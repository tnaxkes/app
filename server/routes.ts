import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertTaskSchema, insertExerciseSchema, insertSummarySchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Tasks
  app.get(api.tasks.list.path, async (_req, res) => {
    const tasks = await storage.getTasks();
    res.json(tasks);
  });

  app.post(api.tasks.create.path, async (req, res) => {
    const data = insertTaskSchema.parse(req.body);
    const task = await storage.createTask(data);
    res.status(201).json(task);
  });

  app.patch(api.tasks.update.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const data = insertTaskSchema.partial().parse(req.body);
    const task = await storage.updateTask(id, data);
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  });

  app.delete(api.tasks.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteTask(id);
    res.status(204).end();
  });

  // Exercises
  app.get(api.exercises.list.path, async (_req, res) => {
    const exercises = await storage.getExercises();
    res.json(exercises);
  });

  app.post(api.exercises.create.path, async (req, res) => {
    const data = insertExerciseSchema.parse(req.body);
    const exercise = await storage.createExercise(data);
    res.status(201).json(exercise);
  });

  app.delete(api.exercises.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteExercise(id);
    res.status(204).end();
  });

  app.post("/api/register", async (req, res) => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Некорректный email" });
    }
    const userId = `u_${Date.now()}`;
    res.json({ success: true, userId });
  });

  // Summaries
  app.get(api.summaries.get.path, async (req, res) => {
    const date = req.params.date;
    const summary = await storage.getSummary(date);
    if (!summary) return res.status(404).json({ message: "Summary not found" });
    res.json(summary);
  });

  app.post(api.summaries.save.path, async (req, res) => {
    const data = insertSummarySchema.parse(req.body);
    const summary = await storage.saveSummary(data);
    res.json(summary);
  });

  return httpServer;
}
