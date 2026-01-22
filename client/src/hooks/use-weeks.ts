import { useState, useEffect } from "react";
import { type Week, type InsertWeek } from "@shared/schema";

export function useWeeks() {
  const [weeks, setWeeks] = useState<Week[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("weeks");
    if (stored) {
      setWeeks(JSON.parse(stored));
    }
  }, []);

  const activeWeek = weeks.find((w) => w.active);

  const startWeek = (data: Omit<InsertWeek, "startDate" | "active">) => {
    // Get current Monday
    const today = new Date();
    const day = today.getDay(); // 0 (Sun) to 6 (Sat)
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    const startDate = monday.toISOString().split("T")[0];

    const newWeek: Week = {
      id: Date.now(),
      ...data,
      startDate,
      active: true,
    };

    const updatedWeeks = [...weeks.map(w => ({ ...w, active: false })), newWeek];
    setWeeks(updatedWeeks);
    localStorage.setItem("weeks", JSON.stringify(updatedWeeks));
  };

  return { activeWeek, startWeek };
}
