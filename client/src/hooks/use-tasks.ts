import { useState, useEffect, useCallback } from "react";
import type { Task, InsertTask } from "@shared/schema";
import { getTodayISO } from "@/data/dataClient";

const STORAGE_KEY = "daily_tasks";

function loadTasksForDate(date: string): Task[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const all = JSON.parse(stored);
      return all[date] || [];
    }
  } catch {}

  try {
    const oldTasks = localStorage.getItem("mvp_tasks");
    if (oldTasks) {
      const parsed = JSON.parse(oldTasks);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const migrated: Record<string, Task[]> = { [date]: parsed };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        localStorage.removeItem("mvp_tasks");
        return parsed;
      }
    }
  } catch {}

  return [];
}

function saveTasksForDate(date: string, tasks: Task[]) {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const all = stored ? JSON.parse(stored) : {};
    all[date] = tasks;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {}
}

export function useTasks() {
  const todayDate = getTodayISO();
  const [tasks, setTasks] = useState<Task[]>(() => loadTasksForDate(todayDate));

  useEffect(() => {
    saveTasksForDate(todayDate, tasks);
  }, [tasks, todayDate]);

  const createTask = useCallback((data: InsertTask) => {
    const newTask: Task = {
      id: Date.now(),
      title: data.title,
      completed: data.completed || false,
    };
    setTasks(prev => [newTask, ...prev]);
  }, []);

  const toggleTask = useCallback((id: number) => {
    setTasks(prev => prev.map(t =>
      t.id === id ? { ...t, completed: !t.completed } : t
    ));
  }, []);

  const deleteTask = useCallback((id: number) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setTasks(prev => prev.filter(t => !t.completed));
  }, []);

  return {
    tasks,
    isLoading: false,
    createTask,
    toggleTask,
    deleteTask,
    clearCompleted
  };
}
