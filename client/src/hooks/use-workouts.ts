import { useState, useEffect } from "react";
import { type Workout, type InsertWorkout } from "@shared/schema";

export function useWorkouts() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("workouts");
    if (stored) {
      setWorkouts(JSON.parse(stored));
    }
  }, []);

  const createWorkout = (exercises: { name: string; details: string }[], date?: string) => {
    const newWorkout: Workout = {
      id: Date.now(),
      date: date || new Date().toISOString().split("T")[0],
      exercises: JSON.stringify(exercises),
    };
    const updated = [newWorkout, ...workouts];
    setWorkouts(updated);
    localStorage.setItem("workouts", JSON.stringify(updated));
    return newWorkout;
  };

  const deleteWorkout = (id: number) => {
    const updated = workouts.filter(w => w.id !== id);
    setWorkouts(updated);
    localStorage.setItem("workouts", JSON.stringify(updated));
  };

  const updateWorkout = (id: number, exercises: { name: string; details: string }[], date?: string) => {
    const updated = workouts.map(w => w.id === id ? {
      ...w,
      date: date || w.date,
      exercises: JSON.stringify(exercises)
    } : w);
    setWorkouts(updated);
    localStorage.setItem("workouts", JSON.stringify(updated));
  };

  return { workouts, createWorkout, deleteWorkout, updateWorkout };
}
