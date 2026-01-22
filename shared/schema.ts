import { pgTable, text, serial, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  completed: boolean("completed").default(false).notNull(),
});

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  details: text("details").notNull(), // e.g., "3 sets of 10" or "30 mins"
});

export const summaries = pgTable("summaries", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
});

export const weeks = pgTable("weeks", {
  id: serial("id").primaryKey(),
  mainGoal: text("mainGoal").notNull(),
  secondaryGoal1: text("secondaryGoal1"),
  secondaryGoal2: text("secondaryGoal2"),
  startDate: text("startDate").notNull(), // YYYY-MM-DD (current Monday)
  active: boolean("active").default(true).notNull(),
  dailyLogs: text("dailyLogs").default("[]").notNull(), // JSON string: {date, goal, status, blocker}[]
  isMainGoalCompleted: boolean("isMainGoalCompleted").default(false),
  meaningful: text("meaningful"), // 'yes' | 'neutral' | 'no'
});

export const insertTaskSchema = createInsertSchema(tasks).omit({ id: true });
export const insertExerciseSchema = createInsertSchema(exercises).omit({ id: true });
export const insertSummarySchema = createInsertSchema(summaries).omit({ id: true });
export const insertWeekSchema = createInsertSchema(weeks).omit({ id: true });

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = z.infer<typeof insertExerciseSchema>;

export type Summary = typeof summaries.$inferSelect;
export const workouts = pgTable("workouts", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(), // YYYY-MM-DD
  exercises: text("exercises").default("[]").notNull(), // JSON string: {name, details}[]
});

export const insertWorkoutSchema = createInsertSchema(workouts).omit({ id: true });
export type Workout = typeof workouts.$inferSelect;
export type InsertWorkout = z.infer<typeof insertWorkoutSchema>;
export type InsertWeek = z.infer<typeof insertWeekSchema>;
