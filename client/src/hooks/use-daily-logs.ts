import { useState, useEffect, useCallback } from "react";

export interface DailyLog {
  date: string;
  goal: string;
  status: string;
  blocker: string;
  stage: number;
  progress?: number;
  currentBlocker?: string;
  stuckReason?: string;
}

const STORAGE_KEY = "dailyLogs";

function loadLogs(): DailyLog[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}

  try {
    const weeksStr = localStorage.getItem("weeks");
    if (weeksStr) {
      const weeks = JSON.parse(weeksStr);
      const migrated: DailyLog[] = [];
      for (const w of weeks) {
        try {
          const logs = JSON.parse(w.dailyLogs || "[]") as any[];
          for (const l of logs) {
            if (l.date && l.goal) {
              migrated.push({
                date: l.date,
                goal: l.goal,
                status: l.status || "",
                blocker: l.blocker || "",
                stage: l.stage || 0,
                progress: (l.stage || 0) * 25,
              });
            }
          }
        } catch {}
      }
      if (migrated.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {}

  return [];
}

export function useDailyLogs() {
  const [logs, setLogs] = useState<DailyLog[]>(() => loadLogs());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  }, [logs]);

  const getLog = useCallback((date: string): DailyLog | undefined => {
    return logs.find(l => l.date === date);
  }, [logs]);

  const saveLog = useCallback((log: DailyLog) => {
    setLogs(prev => {
      const filtered = prev.filter(l => l.date !== log.date);
      return [...filtered, log];
    });
  }, []);

  const getStreak = useCallback((todayISO: string): number => {
    const dates = new Set(logs.filter(l => l.goal).map(l => l.date));
    let streak = 0;
    let d = new Date(todayISO);
    while (true) {
      const iso = d.toISOString().split("T")[0];
      if (dates.has(iso)) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [logs]);

  const getCompletedStreak = useCallback((todayISO: string): number => {
    const completedDates = new Set(
      logs.filter(l => l.status === "сделал").map(l => l.date)
    );
    let streak = 0;
    let d = new Date(todayISO);
    while (true) {
      const iso = d.toISOString().split("T")[0];
      if (completedDates.has(iso)) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [logs]);

  const getLogsForPeriod = useCallback((fromISO: string, toISO: string): DailyLog[] => {
    return logs.filter(l => l.date >= fromISO && l.date <= toISO);
  }, [logs]);

  return { logs, getLog, saveLog, getStreak, getCompletedStreak, getLogsForPeriod };
}
