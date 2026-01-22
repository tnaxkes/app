import { users, type User, type InsertUser, type Task, type InsertTask, type Exercise, type InsertExercise, type Summary, type InsertSummary } from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Tasks
  getTasks(): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, updates: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<void>;

  // Exercises
  getExercises(): Promise<Exercise[]>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  deleteExercise(id: number): Promise<void>;

  // Summaries
  getSummary(date: string): Promise<Summary | undefined>;
  saveSummary(summary: InsertSummary): Promise<Summary>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private tasks: Map<number, Task>;
  private exercises: Map<number, Exercise>;
  private summaries: Map<string, Summary>;
  private currentId: number;

  constructor() {
    this.users = new Map();
    this.tasks = new Map();
    this.exercises = new Map();
    this.summaries = new Map();
    this.currentId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getTasks(): Promise<Task[]> {
    return Array.from(this.tasks.values());
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const id = this.currentId++;
    const task: Task = { ...insertTask, id, completed: insertTask.completed ?? false };
    this.tasks.set(id, task);
    return task;
  }

  async updateTask(id: number, updates: Partial<InsertTask>): Promise<Task | undefined> {
    const existing = this.tasks.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates };
    this.tasks.set(id, updated);
    return updated;
  }

  async deleteTask(id: number): Promise<void> {
    this.tasks.delete(id);
  }

  async getExercises(): Promise<Exercise[]> {
    return Array.from(this.exercises.values());
  }

  async createExercise(insertExercise: InsertExercise): Promise<Exercise> {
    const id = this.currentId++;
    const exercise: Exercise = { ...insertExercise, id };
    this.exercises.set(id, exercise);
    return exercise;
  }

  async deleteExercise(id: number): Promise<void> {
    this.exercises.delete(id);
  }

  async getSummary(date: string): Promise<Summary | undefined> {
    return this.summaries.get(date);
  }

  async saveSummary(insertSummary: InsertSummary): Promise<Summary> {
    // Check if exists for date, if so update, else create? 
    // Simplified: always create new ID, but overwrite in map key if using date as key?
    // Actually map is by ID usually, but here I used a map by date for lookup convenience?
    // Let's just use the summaries map properly.
    
    // Find existing by date
    const existing = Array.from(this.summaries.values()).find(s => s.date === insertSummary.date);
    if (existing) {
        const updated = { ...existing, ...insertSummary };
        this.summaries.set(existing.date, updated); // Map key could be date
        return updated;
    }

    const id = this.currentId++;
    const summary: Summary = { ...insertSummary, id };
    this.summaries.set(summary.date, summary);
    return summary;
  }
}

export const storage = new MemStorage();
