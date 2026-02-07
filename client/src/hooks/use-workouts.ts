import { useState, useEffect } from "react";
import { type Workout, type InsertWorkout } from "@shared/schema";

function normalize(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(normalized: string): string {
  return normalized.replace(/\s+/g, "_");
}

function getAliases(): Record<string, string> {
  try {
    const raw = localStorage.getItem("exercise_aliases");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAliases(aliases: Record<string, string>) {
  localStorage.setItem("exercise_aliases", JSON.stringify(aliases));
}

function resolveKey(name: string): string {
  const norm = normalize(name);
  if (!norm) return slugify(normalize(name.trim().toLowerCase()) || "unknown");
  const aliases = getAliases();
  if (aliases[norm]) return aliases[norm];
  const key = slugify(norm);
  aliases[norm] = key;
  saveAliases(aliases);
  return key;
}

export interface ExerciseEntry {
  name: string;
  key: string;
  details: string;
}

export function useWorkouts() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("workouts");
    if (stored) {
      setWorkouts(JSON.parse(stored));
    }
  }, []);

  const createWorkout = (exercises: { name: string; details: string }[], date?: string) => {
    const enriched: ExerciseEntry[] = exercises.map(ex => ({
      name: ex.name,
      key: resolveKey(ex.name),
      details: ex.details,
    }));

    const newWorkout: Workout = {
      id: Date.now(),
      date: date || new Date().toISOString().split("T")[0],
      exercises: JSON.stringify(enriched),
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
    const enriched: ExerciseEntry[] = exercises.map(ex => ({
      name: ex.name,
      key: resolveKey(ex.name),
      details: ex.details,
    }));

    const updated = workouts.map(w => w.id === id ? {
      ...w,
      date: date || w.date,
      exercises: JSON.stringify(enriched)
    } : w);
    setWorkouts(updated);
    localStorage.setItem("workouts", JSON.stringify(updated));
  };

  const getExerciseHistory = (): { name: string; key: string }[] => {
    const map = new Map<string, { name: string; id: number }>();
    workouts.forEach(w => {
      try {
        const exList = JSON.parse(w.exercises) as ExerciseEntry[];
        exList.forEach(ex => {
          const key = ex.key || resolveKey(ex.name);
          const existing = map.get(key);
          if (!existing || w.id > existing.id) {
            map.set(key, { name: ex.name, id: w.id });
          }
        });
      } catch {}
    });
    return Array.from(map.entries())
      .map(([key, val]) => ({ key, name: val.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  };

  const getExerciseProgressByKey = (targetKey: string) => {
    const entries: { date: string; id: number; sets: { reps: string; weight: string }[] }[] = [];
    workouts.forEach(w => {
      try {
        const exList = JSON.parse(w.exercises) as ExerciseEntry[];
        exList.forEach(ex => {
          const key = ex.key || resolveKey(ex.name);
          if (key === targetKey) {
            const sets = ex.details.split(", ").map((s: string) => {
              const separator = s.includes("@") ? "@" : "x";
              const [reps, rest] = s.split(separator);
              const weight = rest?.replace("кг", "") || "0";
              return { reps, weight };
            });
            entries.push({ date: w.date, id: w.id, sets });
          }
        });
      } catch {}
    });
    return entries.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  };

  return { workouts, createWorkout, deleteWorkout, updateWorkout, getExerciseHistory, getExerciseProgressByKey };
}
