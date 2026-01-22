import { useState, useEffect } from "react";
import type { Exercise, InsertExercise } from "@shared/schema";
import { format } from "date-fns";

const STORAGE_KEY = "mvp_exercises";

// We'll augment the Exercise type locally to include a date for the log
type ExerciseWithDate = Exercise & { date: string };

export function useExercises() {
  const [exercises, setExercises] = useState<ExerciseWithDate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setExercises(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse exercises", e);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(exercises));
    }
  }, [exercises, isLoading]);

  const createExercise = (data: InsertExercise) => {
    const newExercise: ExerciseWithDate = {
      id: Date.now(),
      name: data.name,
      details: data.details,
      date: format(new Date(), 'yyyy-MM-dd')
    };
    setExercises(prev => [newExercise, ...prev]);
  };

  const deleteExercise = (id: number) => {
    setExercises(prev => prev.filter(e => e.id !== id));
  };

  const getTodayExercises = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return exercises.filter(e => e.date === today);
  };

  return {
    exercises,
    isLoading,
    createExercise,
    deleteExercise,
    getTodayExercises,
    allExercisesCount: exercises.length
  };
}
