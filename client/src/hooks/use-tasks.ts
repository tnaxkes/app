import { useState, useEffect } from "react";
import type { Task, InsertTask } from "@shared/schema";

const STORAGE_KEY = "mvp_tasks";

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse tasks", e);
      }
    }
    setIsLoading(false);
  }, []);

  // Sync to local storage whenever tasks change
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }
  }, [tasks, isLoading]);

  const createTask = (data: InsertTask) => {
    const newTask: Task = {
      id: Date.now(), // Simple ID generation for local storage
      title: data.title,
      completed: data.completed || false,
    };
    setTasks(prev => [newTask, ...prev]);
  };

  const toggleTask = (id: number) => {
    setTasks(prev => prev.map(t => 
      t.id === id ? { ...t, completed: !t.completed } : t
    ));
  };

  const deleteTask = (id: number) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const clearCompleted = () => {
    setTasks(prev => prev.filter(t => !t.completed));
  };

  return {
    tasks,
    isLoading,
    createTask,
    toggleTask,
    deleteTask,
    clearCompleted
  };
}
