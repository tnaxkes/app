import { useState, useEffect } from "react";
import type { Summary, InsertSummary } from "@shared/schema";
import { format } from "date-fns";

const STORAGE_KEY = "mvp_summaries";

export function useSummaries() {
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setSummaries(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse summaries", e);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(summaries));
    }
  }, [summaries, isLoading]);

  const getTodaySummary = (): Summary | undefined => {
    return summaries.find(s => s.date === today);
  };

  const saveSummary = (content: string) => {
    setSummaries(prev => {
      const existingIndex = prev.findIndex(s => s.date === today);
      if (existingIndex >= 0) {
        // Update existing
        const newSummaries = [...prev];
        newSummaries[existingIndex] = { ...newSummaries[existingIndex], content };
        return newSummaries;
      } else {
        // Create new
        const newSummary: Summary = {
          id: Date.now(),
          content,
          date: today
        };
        return [...prev, newSummary];
      }
    });
  };

  return {
    summaries,
    isLoading,
    getTodaySummary,
    saveSummary
  };
}
