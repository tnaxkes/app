import { useState, useEffect, useMemo } from "react";
import { useWorkouts } from "@/hooks/use-workouts";
import { Layout } from "@/components/Layout";
import {
  Plus, Dumbbell, X, Check, Trash2, Edit2, ChevronDown, ChevronUp,
  ClipboardList, Save, Trophy, TrendingUp, ArrowUpRight, ArrowDownRight,
  Calendar, BarChart3, Flame, Target, Weight, Zap, AlertTriangle, Activity,
  ShieldCheck, ShieldAlert, ShieldX, Crosshair, Lock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { GlowCard } from "@/components/GlowCard";
import { useAuth } from "@/contexts/AuthContext";

interface ExerciseSet {
  reps: string;
  weight: string;
}

interface Exercise {
  name: string;
  sets: ExerciseSet[];
}

function parseSets(details: string): { reps: number; weight: number }[] {
  return details.split(", ").map((s: string) => {
    const sep = s.includes("@") ? "@" : "x";
    const [reps, rest] = s.split(sep);
    const weight = parseFloat(rest?.replace("кг", "") || "0");
    return { reps: parseInt(reps) || 0, weight: weight || 0 };
  });
}

function formatDateShort(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function isoShift(iso: string, days: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function getWorkoutVolume(w: any): number {
  try {
    const exList = JSON.parse(w.exercises);
    let vol = 0;
    exList.forEach((ex: any) => {
      parseSets(ex.details).forEach(s => { vol += s.reps * s.weight; });
    });
    return vol;
  } catch { return 0; }
}

function getExerciseMetric(w: any, exKey: string): { volume: number; topSet: number } {
  try {
    const exList = JSON.parse(w.exercises);
    for (const ex of exList) {
      const key = ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_");
      if (key === exKey) {
        const sets = parseSets(ex.details);
        const volume = sets.reduce((a, s) => a + s.reps * s.weight, 0);
        const topSet = Math.max(...sets.map(s => s.weight), 0);
        return { volume, topSet };
      }
    }
  } catch {}
  return { volume: 0, topSet: 0 };
}

function getMaxStreak(workoutDates: string[]): number {
  if (workoutDates.length === 0) return 0;
  const sorted = Array.from(new Set(workoutDates)).sort();
  let maxStreak = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays <= 2) { current++; maxStreak = Math.max(maxStreak, current); }
    else { current = 1; }
  }
  return maxStreak;
}

function getMonthLabel(iso: string): string {
  const d = new Date(iso);
  const months = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];
  return months[d.getMonth()];
}

function generateMonthInsight(data: { workoutCount: number; avgPerWeek: number; maxStreak: number; totalVolume: number; weeklyVolumes: number[]; exerciseStatuses: { progress: number; stagnation: number; regress: number } }): string[] {
  const insights: string[] = [];
  const { workoutCount, avgPerWeek, weeklyVolumes, exerciseStatuses } = data;

  if (workoutCount === 0) return ["Нет тренировок за месяц"];

  const volTrend = weeklyVolumes.length >= 2 ? weeklyVolumes[weeklyVolumes.length - 1] - weeklyVolumes[0] : 0;
  const volStable = weeklyVolumes.length >= 2 && weeklyVolumes.every((v, i) => i === 0 || Math.abs(v - weeklyVolumes[i - 1]) / Math.max(weeklyVolumes[i - 1], 1) < 0.15);

  if (exerciseStatuses.progress > exerciseStatuses.regress && volTrend > 0) {
    insights.push("Прогресс идёт — нагрузка растёт");
  } else if (exerciseStatuses.progress > 0 && !volStable) {
    insights.push("Прогресс есть, но нагрузка нестабильна");
  } else if (exerciseStatuses.regress > exerciseStatuses.progress) {
    insights.push("Преобладает регресс — стоит пересмотреть программу");
  } else if (exerciseStatuses.stagnation >= exerciseStatuses.progress && exerciseStatuses.stagnation >= exerciseStatuses.regress) {
    insights.push("Большинство упражнений в стагнации — нужна прогрессия");
  }

  if (avgPerWeek < 2) {
    insights.push("Частые пропуски замедляют прогресс");
  } else if (avgPerWeek >= 4) {
    insights.push("Высокая частота тренировок — следите за восстановлением");
  }

  if (insights.length === 0) insights.push("Тренировки идут стабильно");
  return insights.slice(0, 2);
}

function generateYearInsight(data: { breakdowns: number; rhythmPct: number; activeMonths: number; noisePct: number; longestBreak: number }): string[] {
  const insights: string[] = [];
  const { breakdowns, rhythmPct, activeMonths, noisePct, longestBreak } = data;

  if (breakdowns >= 4) {
    insights.push("Год неровный из-за провалов — много месяцев без системы");
  } else if (rhythmPct >= 70 && activeMonths >= 9) {
    insights.push("Система стабильна — тренировки регулярны весь год");
  } else if (rhythmPct >= 50) {
    insights.push("Ритм есть, но с провалами — нужна устойчивость");
  } else {
    insights.push("Тренировки нерегулярны — нужна дисциплина");
  }

  if (noisePct >= 40) {
    insights.push("Слишком много разовых упражнений — сократи набор");
  } else if (longestBreak >= 21) {
    insights.push("Длинные перерывы обнуляют прогресс");
  }

  if (insights.length === 0) insights.push("Продолжайте текущий курс");
  return insights.slice(0, 2);
}

function generateYearFocus(data: { longestBreak: number; noisePct: number; rhythmPct: number }): string {
  if (data.longestBreak > 14) return "Не допускать пауз больше 7 дней";
  if (data.noisePct > 40) return "Сократить набор упражнений до 5–7 на цикл 8 недель";
  if (data.rhythmPct < 60) return "Минимум 2 тренировки каждые 7 дней";
  return "Держать текущий ритм и постепенно повышать нагрузку";
}

function StatCard({ icon, iconColor, iconBg, value, label, testId }: { icon: any; iconColor: string; iconBg: string; value: string | number; label: string; testId?: string }) {
  const Icon = icon;
  return (
    <GlowCard glow="green" glowPosition="80% 20%" className="p-4 space-y-1.5">
      <div className={clsx("w-8 h-8 rounded-xl flex items-center justify-center", iconBg)}>
        <Icon className={clsx("w-4 h-4", iconColor)} />
      </div>
      <span className="text-2xl font-display font-bold text-white block" data-testid={testId}>{value}</span>
      <span className="text-[9px] text-muted-foreground uppercase tracking-widest block">{label}</span>
    </GlowCard>
  );
}

function BarChartBlock({ data, title, testId }: { data: { label: string; value: number }[]; title: string; testId?: string }) {
  const maxVal = Math.max(...data.map(d => d.value), 1);
  return (
    <GlowCard glow="blue" glowPosition="50% 80%" className="p-4 space-y-3" data-testid={testId}>
      <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{title}</h3>
      <div className="flex items-end justify-between gap-1 px-1" style={{ height: "100px" }}>
        {data.map((d, i) => {
          const h = Math.max(4, (d.value / maxVal) * 72);
          return (
            <div key={i} className="flex flex-col items-center gap-1 flex-1">
              {d.value > 0 && <span className="text-[8px] font-bold text-primary">{d.value}</span>}
              <div
                className={clsx("w-full rounded-md transition-all", d.value > 0 ? "bg-primary" : "bg-white/[0.03]")}
                style={{ height: `${d.value > 0 ? h : 4}px`, maxWidth: "28px", margin: "0 auto" }}
              />
              <span className="text-[7px] font-bold text-muted-foreground">{d.label}</span>
            </div>
          );
        })}
      </div>
    </GlowCard>
  );
}

function InsightCard({ insights, title }: { insights: string[]; title: string }) {
  return (
    <GlowCard glow="emerald" glowPosition="10% 50%" className="p-4 space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
          <Zap className="w-3.5 h-3.5 text-primary" />
        </div>
        <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">{title}</h3>
      </div>
      {insights.map((ins, i) => (
        <p key={i} className="text-sm text-muted-foreground leading-relaxed">{ins}</p>
      ))}
    </GlowCard>
  );
}

function ExerciseStatusBadge({ status, count }: { status: "progress" | "stagnation" | "regress"; count: number }) {
  const config = {
    progress: { label: "Прогресс", color: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
    stagnation: { label: "Стагнация", color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20" },
    regress: { label: "Регресс", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
  }[status];
  return (
    <div className={clsx("rounded-xl border p-3 text-center space-y-1", config.bg, config.border)}>
      <span className={clsx("text-2xl font-display font-bold block", config.color)}>{count}</span>
      <span className="text-[9px] text-muted-foreground uppercase tracking-widest block">{config.label}</span>
    </div>
  );
}

function SportAnalytics({ workouts, exerciseHistory, getExerciseProgressByKey, onClose }: {
  workouts: any[];
  exerciseHistory: { name: string; key: string }[];
  getExerciseProgressByKey: (key: string) => any[];
  onClose: () => void;
}) {
  const [analyticsPeriod, setAnalyticsPeriod] = useState<"month" | "3months" | "year">("month");
  const [yearChartMetric, setYearChartMetric] = useState<"workouts" | "load" | "progress">("workouts");
  const todayISO = new Date().toISOString().split("T")[0];

  const filtered = useMemo(() => {
    const days = analyticsPeriod === "month" ? 30 : analyticsPeriod === "3months" ? 90 : 365;
    const from = isoShift(todayISO, -days);
    return workouts.filter(w => w.date >= from);
  }, [workouts, analyticsPeriod, todayISO]);

  const prevFiltered = useMemo(() => {
    const days = analyticsPeriod === "month" ? 30 : analyticsPeriod === "3months" ? 90 : 365;
    const from = isoShift(todayISO, -days * 2);
    const to = isoShift(todayISO, -days);
    return workouts.filter(w => w.date >= from && w.date < to);
  }, [workouts, analyticsPeriod, todayISO]);

  const formatVolume = (v: number) => {
    if (v >= 1000) return `${(v / 1000).toFixed(1)}т`;
    return `${v}`;
  };

  const monthAnalytics = useMemo(() => {
    if (analyticsPeriod !== "month") return null;

    const workoutCount = filtered.length;
    const avgPerWeek = Math.round((workoutCount / 4.3) * 10) / 10;
    const maxStreak = getMaxStreak(filtered.map(w => w.date));

    let totalVolume = 0;
    filtered.forEach(w => { totalVolume += getWorkoutVolume(w); });

    const weeklyVolumes: number[] = [];
    for (let i = 3; i >= 0; i--) {
      const weekEnd = isoShift(todayISO, -i * 7);
      const weekStart = isoShift(weekEnd, -6);
      const weekWorkouts = filtered.filter(w => w.date >= weekStart && w.date <= weekEnd);
      weeklyVolumes.push(Math.round(weekWorkouts.reduce((a, w) => a + getWorkoutVolume(w), 0)));
    }

    const exerciseStatuses: { key: string; name: string; status: "progress" | "stagnation" | "regress"; delta: number }[] = [];
    exerciseHistory.forEach(h => {
      const currentWorkouts = filtered.filter(w => {
        try {
          const exList = JSON.parse(w.exercises);
          return exList.some((ex: any) => (ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_")) === h.key);
        } catch { return false; }
      });
      const prevWorkouts = prevFiltered.filter(w => {
        try {
          const exList = JSON.parse(w.exercises);
          return exList.some((ex: any) => (ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_")) === h.key);
        } catch { return false; }
      });

      if (currentWorkouts.length === 0 && prevWorkouts.length === 0) return;

      const currentVol = currentWorkouts.reduce((a, w) => a + getExerciseMetric(w, h.key).volume, 0);
      const prevVol = prevWorkouts.reduce((a, w) => a + getExerciseMetric(w, h.key).volume, 0);

      let delta = 0;
      if (prevVol > 0) delta = ((currentVol - prevVol) / prevVol) * 100;
      else if (currentVol > 0) delta = 100;

      let status: "progress" | "stagnation" | "regress" = "stagnation";
      if (delta >= 5) status = "progress";
      else if (delta <= -5) status = "regress";

      exerciseStatuses.push({ key: h.key, name: h.name, status, delta: Math.round(delta) });
    });

    const statusCounts = {
      progress: exerciseStatuses.filter(e => e.status === "progress").length,
      stagnation: exerciseStatuses.filter(e => e.status === "stagnation").length,
      regress: exerciseStatuses.filter(e => e.status === "regress").length,
    };

    const weeklyChartData = weeklyVolumes.map((v, i) => ({
      label: `${i + 1}`,
      value: v,
    }));

    const insights = generateMonthInsight({
      workoutCount, avgPerWeek, maxStreak, totalVolume,
      weeklyVolumes, exerciseStatuses: statusCounts,
    });

    let avgDaysBetween = 0;
    if (filtered.length >= 2) {
      const dates = Array.from(new Set(filtered.map(w => w.date))).sort();
      if (dates.length >= 2) {
        const totalGap = dates.reduce((acc, d, i) => {
          if (i === 0) return 0;
          return acc + Math.round((new Date(d).getTime() - new Date(dates[i - 1]).getTime()) / 86400000);
        }, 0);
        avgDaysBetween = Math.round(totalGap / (dates.length - 1) * 10) / 10;
      }
    }

    return {
      workoutCount, avgPerWeek, maxStreak, totalVolume: Math.round(totalVolume),
      exerciseStatuses, statusCounts, weeklyChartData, insights, avgDaysBetween,
    };
  }, [filtered, prevFiltered, exerciseHistory, analyticsPeriod, todayISO]);

  const threeMonthAnalytics = useMemo(() => {
    if (analyticsPeriod !== "3months") return null;

    const m1End = todayISO;
    const m1Start = isoShift(todayISO, -29);
    const m2End = isoShift(todayISO, -30);
    const m2Start = isoShift(todayISO, -59);
    const m3End = isoShift(todayISO, -60);
    const m3Start = isoShift(todayISO, -89);

    const m1w = filtered.filter(w => w.date >= m1Start && w.date <= m1End);
    const m2w = filtered.filter(w => w.date >= m2Start && w.date <= m2End);
    const m3w = filtered.filter(w => w.date >= m3Start && w.date <= m3End);
    const buckets = [m3w, m2w, m1w];

    const bucketVolumes = buckets.map(bw => bw.reduce((a, w) => a + getWorkoutVolume(w), 0));

    const allExKeys = new Set<string>();
    filtered.forEach(w => {
      try {
        const exList = JSON.parse(w.exercises);
        exList.forEach((ex: any) => { allExKeys.add(ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_")); });
      } catch {}
    });
    const allKeys = Array.from(allExKeys);

    const exKeyCount = new Map<string, number>();
    allKeys.forEach(k => {
      const count = filtered.filter(w => {
        try {
          const exList = JSON.parse(w.exercises);
          return exList.some((ex: any) => (ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_")) === k);
        } catch { return false; }
      }).length;
      exKeyCount.set(k, count);
    });
    const noiseKeys = allKeys.filter(k => (exKeyCount.get(k) || 0) === 1);
    const noisePct = allKeys.length > 0 ? Math.round((noiseKeys.length / allKeys.length) * 100) : 0;

    const trendNotFalling = bucketVolumes[2] >= bucketVolumes[0];

    const sortedAll = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
    const emptyWorkouts = sortedAll.filter(w => {
      try {
        const exList = JSON.parse(w.exercises);
        const comparableExercises = exList.filter((ex: any) => {
          const key = ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_");
          return sortedAll.some(pw => {
            if (pw.date >= w.date || pw.id === w.id) return false;
            try {
              return JSON.parse(pw.exercises).some((pe: any) => (pe.key || pe.name.toLowerCase().trim().replace(/\s+/g, "_")) === key);
            } catch { return false; }
          });
        });
        if (comparableExercises.length === 0) return false;
        return !comparableExercises.some((ex: any) => {
          const key = ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_");
          const prevW = sortedAll.filter(pw => {
            if (pw.date >= w.date || pw.id === w.id) return false;
            try {
              return JSON.parse(pw.exercises).some((pe: any) => (pe.key || pe.name.toLowerCase().trim().replace(/\s+/g, "_")) === key);
            } catch { return false; }
          }).sort((a: any, b: any) => b.date.localeCompare(a.date))[0];
          if (!prevW) return false;
          const curMetric = getExerciseMetric(w, key).volume;
          const prevMetric = getExerciseMetric(prevW, key).volume;
          return prevMetric > 0 && curMetric >= prevMetric;
        });
      } catch { return false; }
    });
    const emptyPct = filtered.length > 0 ? Math.round((emptyWorkouts.length / filtered.length) * 100) : 0;

    let violations = 0;
    if (!trendNotFalling) violations++;
    if (emptyPct >= 25) violations++;
    if (noisePct >= 35) violations++;

    let systemStatus: "works" | "unstable" | "broken" = "works";
    let systemLabel = "";
    if (filtered.length < 4 || violations >= 3) {
      systemStatus = "broken";
      systemLabel = filtered.length < 4 ? "Слишком мало тренировок" : "Много проблем: нет роста, пропуски, шум";
    } else if (violations >= 1) {
      systemStatus = "unstable";
      const reasons: string[] = [];
      if (!trendNotFalling) reasons.push("нагрузка падает");
      if (emptyPct >= 25) reasons.push("много пустых тренировок");
      if (noisePct >= 35) reasons.push("много случайных упражнений");
      systemLabel = reasons.join(", ");
    } else {
      systemLabel = "Нагрузка растёт, тренировки регулярны";
    }

    const trendDirection: "up" | "flat" | "down" =
      bucketVolumes[2] > bucketVolumes[0] * 1.05 ? "up" :
      bucketVolumes[2] < bucketVolumes[0] * 0.95 ? "down" : "flat";

    const monthLabels = buckets.map((_, i) => {
      const d = new Date(todayISO);
      d.setDate(d.getDate() - (2 - i) * 30);
      return getMonthLabel(d.toISOString().split("T")[0]);
    });

    const avgPerMonth = Math.round(filtered.length / 3 * 10) / 10;

    const sortedDates = Array.from(new Set(filtered.map(w => w.date))).sort();
    let maxGap = 0;
    for (let i = 1; i < sortedDates.length; i++) {
      const gap = Math.round((new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime()) / 86400000);
      if (gap > maxGap) maxGap = gap;
    }

    let avgSeriesWithoutRegress = 0;
    if (filtered.length >= 2) {
      const sorted = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
      let series = 1;
      let seriesCount = 0;
      let seriesSum = 0;
      for (let i = 1; i < sorted.length; i++) {
        const curVol = getWorkoutVolume(sorted[i]);
        const prevVol = getWorkoutVolume(sorted[i - 1]);
        if (prevVol > 0 && curVol < prevVol * 0.95) {
          seriesCount++;
          seriesSum += series;
          series = 1;
        } else {
          series++;
        }
      }
      seriesCount++;
      seriesSum += series;
      avgSeriesWithoutRegress = Math.round(seriesSum / seriesCount * 10) / 10;
    }

    const drivers: { name: string; delta: number }[] = [];
    const exNames = new Map<string, string>();
    exerciseHistory.forEach(h => exNames.set(h.key, h.name));

    allKeys.forEach(k => {
      const volM3 = m3w.reduce((a, w) => a + getExerciseMetric(w, k).volume, 0);
      const volM2 = m2w.reduce((a, w) => a + getExerciseMetric(w, k).volume, 0);
      const volM1 = m1w.reduce((a, w) => a + getExerciseMetric(w, k).volume, 0);
      if (volM3 > 0 && volM2 > volM3 * 1.05 && volM1 > volM2 * 1.05) {
        const delta = Math.round(((volM1 - volM3) / volM3) * 100);
        drivers.push({ name: exNames.get(k) || k, delta });
      }
    });
    drivers.sort((a, b) => b.delta - a.delta);

    let noGrowthPct = 0;
    const keysWithData = allKeys.filter(k => {
      const volM2 = m2w.reduce((a, w) => a + getExerciseMetric(w, k).volume, 0);
      const volM1 = m1w.reduce((a, w) => a + getExerciseMetric(w, k).volume, 0);
      return volM2 > 0 || volM1 > 0;
    });
    if (keysWithData.length > 0) {
      const noGrowth = keysWithData.filter(k => {
        const volM2 = m2w.reduce((a, w) => a + getExerciseMetric(w, k).volume, 0);
        const volM1 = m1w.reduce((a, w) => a + getExerciseMetric(w, k).volume, 0);
        if (volM2 === 0) return true;
        const delta = ((volM1 - volM2) / volM2) * 100;
        return delta >= -5 && delta <= 5;
      });
      noGrowthPct = Math.round((noGrowth.length / keysWithData.length) * 100);
    }

    const insights: string[] = [];
    if (systemStatus === "works" && drivers.length > 0 && noisePct < 20) {
      insights.push("Система даёт рост, тренировки стабильны");
    } else if (systemStatus === "works" && noisePct >= 20) {
      insights.push("Система даёт рост, но перегружена шумом упражнений");
    } else if (systemStatus === "unstable" && maxGap >= 10) {
      insights.push("Прогресс держится, но регулярность нестабильна — есть длинные паузы");
    } else if (systemStatus === "unstable" && drivers.length <= 2 && drivers.length > 0) {
      insights.push(`Рост есть за счёт ${drivers.length} упражнений, остальное стоит`);
    } else if (systemStatus === "unstable") {
      insights.push("Результаты нестабильны — нужна системность");
    } else {
      insights.push("Программа требует пересмотра");
    }
    if (noGrowthPct >= 50) {
      insights.push(`${noGrowthPct}% упражнений без роста — нужна прогрессия`);
    }

    return {
      systemStatus, systemLabel, trendDirection,
      bucketVolumes: bucketVolumes.map(v => Math.round(v)), monthLabels,
      avgPerMonth, maxGap, avgSeriesWithoutRegress,
      drivers: drivers.slice(0, 3),
      noGrowthPct, emptyPct, noisePct,
      insights: insights.slice(0, 2),
    };
  }, [filtered, exerciseHistory, analyticsPeriod, todayISO]);

  const yearAnalytics = useMemo(() => {
    if (analyticsPeriod !== "year") return null;

    const totalWorkouts = filtered.length;

    // Build 12 calendar months
    const monthMap = new Map<string, { count: number; totalLoad: number; progressCount: number }>();
    const monthKeys: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(todayISO);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthMap.set(key, { count: 0, totalLoad: 0, progressCount: 0 });
      monthKeys.push(key);
    }

    // Fill workout counts and load per month
    const sortedFiltered = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
    sortedFiltered.forEach(w => {
      const key = w.date.substring(0, 7);
      const existing = monthMap.get(key);
      if (existing) {
        existing.count++;
        existing.totalLoad += getWorkoutVolume(w);
      }
    });

    // Compute progressCount per month
    // For each exercise in each month, check if metric improved vs its last appearance before this month
    const exNameMap = new Map<string, string>();
    exerciseHistory.forEach(h => exNameMap.set(h.key, h.name));

    monthKeys.forEach(mk => {
      const monthWorkouts = sortedFiltered.filter(w => w.date.substring(0, 7) === mk);
      const beforeWorkouts = sortedFiltered.filter(w => w.date.substring(0, 7) < mk);
      const grewKeys = new Set<string>();

      monthWorkouts.forEach(w => {
        try {
          const exList = JSON.parse(w.exercises);
          exList.forEach((ex: any) => {
            const key = ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_");
            if (grewKeys.has(key)) return;
            // Find last appearance before this month
            const prevW = [...beforeWorkouts].reverse().find(pw => {
              try {
                return JSON.parse(pw.exercises).some((pe: any) => (pe.key || pe.name.toLowerCase().trim().replace(/\s+/g, "_")) === key);
              } catch { return false; }
            });
            if (prevW) {
              const curM = getExerciseMetric(w, key).volume;
              const prevM = getExerciseMetric(prevW, key).volume;
              if (prevM > 0 && curM > prevM * 1.05) grewKeys.add(key);
            }
          });
        } catch {}
      });

      const entry = monthMap.get(mk);
      if (entry) entry.progressCount = grewKeys.size;
    });

    const monthEntries = monthKeys.map(key => {
      const val = monthMap.get(key)!;
      return {
        key,
        label: getMonthLabel(key + "-01"),
        workoutsCount: val.count,
        totalLoad: Math.round(val.totalLoad),
        progressCount: val.progressCount,
      };
    });

    // Card 1: Year summary
    // Determine actual coverage: from first workout date to today
    const sortedDates = Array.from(new Set(sortedFiltered.map(w => w.date))).sort();
    const firstWorkoutDate = sortedDates.length > 0 ? sortedDates[0] : isoShift(todayISO, -365);
    const coverageDays = Math.max(1, Math.round((new Date(todayISO).getTime() - new Date(firstWorkoutDate).getTime()) / 86400000));
    const coverageWeeks = Math.max(1, Math.ceil(coverageDays / 7));

    // Count only months within coverage for activeMonths
    const coverageMonthKeys = monthKeys.filter(mk => mk >= firstWorkoutDate.substring(0, 7));
    const activeMonths = monthEntries.filter(m => m.workoutsCount >= 4 && coverageMonthKeys.includes(m.key)).length;

    // Best week streak: anchored to first workout date
    const weekSet = new Set<number>();
    const anchorDate = new Date(firstWorkoutDate);
    sortedFiltered.forEach(w => {
      const d = new Date(w.date);
      const diffMs = d.getTime() - anchorDate.getTime();
      const weekNum = Math.floor(diffMs / (7 * 86400000));
      weekSet.add(weekNum);
    });
    const maxWeekNum = Math.max(...Array.from(weekSet), 0);
    let bestWeekStreak = 0;
    let curStreak = 0;
    for (let wk = 0; wk <= maxWeekNum; wk++) {
      if (weekSet.has(wk)) { curStreak++; bestWeekStreak = Math.max(bestWeekStreak, curStreak); }
      else { curStreak = 0; }
    }

    // Longest break
    let longestBreak = 0;
    for (let i = 1; i < sortedDates.length; i++) {
      const gap = Math.round((new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime()) / 86400000);
      longestBreak = Math.max(longestBreak, gap);
    }

    // Card 3: Stability - use actual coverage
    const avgFrequency = Math.round(totalWorkouts / coverageWeeks * 10) / 10;
    const weeksActive = weekSet.size;
    const rhythmPct = Math.round((weeksActive / coverageWeeks) * 100);
    // Breakdowns: only count months within coverage window
    const breakdowns = monthEntries.filter(m => coverageMonthKeys.includes(m.key) && m.workoutsCount <= 2).length;

    // Card 4: Exercise results - use first/last appearance
    const exerciseGrowth: { name: string; delta: number; appearances: number }[] = [];
    const exerciseVariability: { name: string; avgAbsChange: number; appearances: number }[] = [];
    exerciseHistory.forEach(h => {
      const appearances = sortedFiltered.filter(w => {
        try { return JSON.parse(w.exercises).some((e: any) => (e.key || e.name.toLowerCase().trim().replace(/\s+/g, "_")) === h.key); }
        catch { return false; }
      });
      if (appearances.length >= 2) {
        const firstMetric = getExerciseMetric(appearances[0], h.key).volume;
        const lastMetric = getExerciseMetric(appearances[appearances.length - 1], h.key).volume;
        const delta = firstMetric > 0 ? Math.round(((lastMetric - firstMetric) / firstMetric) * 100) : (lastMetric > 0 ? 100 : 0);
        exerciseGrowth.push({ name: h.name, delta, appearances: appearances.length });

        // Variability: avg absolute % change between consecutive appearances
        let totalAbsChange = 0;
        for (let i = 1; i < appearances.length; i++) {
          const prev = getExerciseMetric(appearances[i - 1], h.key).volume;
          const cur = getExerciseMetric(appearances[i], h.key).volume;
          if (prev > 0) totalAbsChange += Math.abs((cur - prev) / prev * 100);
        }
        const avgAbsChange = Math.round(totalAbsChange / (appearances.length - 1));
        exerciseVariability.push({ name: h.name, avgAbsChange, appearances: appearances.length });
      }
    });

    const growthSorted = [...exerciseGrowth].sort((a, b) => b.delta - a.delta);
    const top3 = growthSorted.slice(0, 3).filter(e => e.delta > 0);
    const bottom3 = growthSorted.filter(e => e.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 3);
    const stableCandidates = exerciseVariability.filter(e => e.appearances >= 4);
    const mostStable = stableCandidates.length > 0 ? stableCandidates.reduce((a, b) => a.avgAbsChange < b.avgAbsChange ? a : b) : null;

    // Card 5: Obstacles
    const allExKeys = new Set<string>();
    const exKeyAppearances = new Map<string, string[]>();
    sortedFiltered.forEach(w => {
      try {
        const exList = JSON.parse(w.exercises);
        exList.forEach((ex: any) => {
          const key = ex.key || ex.name.toLowerCase().trim().replace(/\s+/g, "_");
          allExKeys.add(key);
          const dates = exKeyAppearances.get(key) || [];
          dates.push(w.date);
          exKeyAppearances.set(key, dates);
        });
      } catch {}
    });
    const singleUseKeys = Array.from(allExKeys).filter(k => (exKeyAppearances.get(k) || []).length === 1);
    const noisePct = allExKeys.size > 0 ? Math.round((singleUseKeys.length / allExKeys.size) * 100) : 0;

    // Only count months within coverage that had workouts but no progress (and aren't the very first month with data)
    const emptyPeriods = monthEntries.filter(m => coverageMonthKeys.includes(m.key) && m.key > coverageMonthKeys[0] && m.workoutsCount > 0 && m.progressCount === 0).length;

    let baseSkips = 0;
    exKeyAppearances.forEach((dates) => {
      const sorted = Array.from(new Set(dates)).sort();
      for (let i = 1; i < sorted.length; i++) {
        const gap = Math.round((new Date(sorted[i]).getTime() - new Date(sorted[i - 1]).getTime()) / 86400000);
        if (gap > 30) { baseSkips++; break; }
      }
    });

    // Card 6: Insights
    const insights = generateYearInsight({ breakdowns, rhythmPct, activeMonths, noisePct, longestBreak });

    // Card 7: Focus
    const focusAdvice = generateYearFocus({ longestBreak, noisePct, rhythmPct });

    return {
      totalWorkouts, activeMonths, bestWeekStreak, longestBreak,
      monthEntries,
      avgFrequency, rhythmPct, breakdowns,
      top3, bottom3, mostStable,
      noisePct, emptyPeriods, baseSkips,
      insights, focusAdvice,
    };
  }, [filtered, exerciseHistory, analyticsPeriod, todayISO]);

  return (
    <motion.div
      key="analytics"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-4 pb-8"
    >
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-display font-bold text-white" data-testid="text-sport-analytics-title">
          Аналитика тренировок
        </h2>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground" data-testid="button-close-sport-analytics">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex bg-white/[0.03] p-1 rounded-xl border border-white/5" data-testid="sport-analytics-period">
        {([
          { id: "month" as const, label: "Месяц" },
          { id: "3months" as const, label: "3 мес" },
          { id: "year" as const, label: "Год" },
        ]).map(p => (
          <button
            key={p.id}
            onClick={() => setAnalyticsPeriod(p.id)}
            className={clsx(
              "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
              analyticsPeriod === p.id ? "bg-primary/15 text-primary" : "text-muted-foreground"
            )}
            data-testid={`button-sport-period-${p.id}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 space-y-2">
          <Dumbbell className="w-10 h-10 text-muted-foreground/20 mx-auto" />
          <p className="text-muted-foreground text-sm">Нет тренировок за период</p>
        </div>
      ) : (
        <>
          {/* ====== MONTH VIEW ====== */}
          {analyticsPeriod === "month" && monthAnalytics && (
            <div className="space-y-4">
              {/* 1) Month Summary */}
              <GlowCard glow="green" glowPosition="80% 30%" className="p-4 space-y-3" data-testid="month-summary">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Итог месяца</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-primary/[0.06] border border-primary/15 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-primary block" data-testid="text-month-workouts">{monthAnalytics.workoutCount}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Тренировок</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block" data-testid="text-month-progress">{monthAnalytics.statusCounts.progress}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">В прогрессе</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", (monthAnalytics.statusCounts.stagnation + monthAnalytics.statusCounts.regress) > 0 ? "text-red-400" : "text-white")} data-testid="text-month-no-growth">
                      {monthAnalytics.statusCounts.stagnation + monthAnalytics.statusCounts.regress}
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Без роста</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block" data-testid="text-month-stability">{monthAnalytics.avgDaysBetween || "—"}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Дн. между трен.</span>
                  </div>
                </div>
              </GlowCard>

              {/* 2) Weekly Trend Chart */}
              {(() => {
                const vols = monthAnalytics.weeklyChartData.map(d => d.value);
                const labels = monthAnalytics.weeklyChartData.map(d => d.label);
                const maxV = Math.max(...vols, 1);
                const W = 340;
                const H = 100;
                const padX = 40;
                const padY = 16;
                const chartW = W - padX * 2;
                const chartH = H - padY * 2;
                const pts = vols.map((v, i) => ({
                  x: padX + (i / (vols.length - 1)) * chartW,
                  y: padY + chartH - (v / maxV) * chartH,
                  v,
                }));

                let pathD = `M ${pts[0].x} ${pts[0].y}`;
                for (let i = 1; i < pts.length; i++) {
                  const cp1x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * 0.4;
                  const cp1y = pts[i - 1].y;
                  const cp2x = pts[i].x - (pts[i].x - pts[i - 1].x) * 0.4;
                  const cp2y = pts[i].y;
                  pathD += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pts[i].x} ${pts[i].y}`;
                }
                const areaD = `${pathD} L ${pts[pts.length - 1].x} ${padY + chartH} L ${pts[0].x} ${padY + chartH} Z`;
                const trendDir = vols[vols.length - 1] > vols[0] * 1.1 ? "up" : vols[vols.length - 1] < vols[0] * 0.9 ? "down" : "flat";
                const lineColor = trendDir === "up" ? "hsl(158,64%,52%)" : trendDir === "down" ? "hsl(0,72%,60%)" : "hsl(45,93%,60%)";
                const gradId = "trendMonth";

                return (
                  <GlowCard glow="blue" glowPosition="50% 80%" className="p-4 space-y-2" data-testid="month-trend-chart">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Тренд нагрузки</h3>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: `${H}px` }}>
                      <defs>
                        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={lineColor} stopOpacity="0.25" />
                          <stop offset="100%" stopColor={lineColor} stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d={areaD} fill={`url(#${gradId})`} />
                      <path d={pathD} fill="none" stroke={lineColor} strokeWidth="2.5" strokeLinecap="round" />
                      {pts.map((p, i) => (
                        <g key={i}>
                          <circle cx={p.x} cy={p.y} r={i === pts.length - 1 ? 5 : 3.5} fill={lineColor} stroke="rgba(0,0,0,0.4)" strokeWidth="1.5" />
                          <text x={p.x} y={p.y - 10} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
                            {p.v >= 1000 ? `${(p.v / 1000).toFixed(1)}т` : p.v}
                          </text>
                          <text x={p.x} y={padY + chartH + 13} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="8" fontWeight="bold" fontFamily="sans-serif">
                            {labels[i]}
                          </text>
                        </g>
                      ))}
                    </svg>
                    <div className="text-center">
                      <span className={clsx("text-xs font-bold",
                        trendDir === "up" ? "text-primary" : trendDir === "down" ? "text-red-400" : "text-yellow-400"
                      )}>
                        {trendDir === "up" ? "↗ рост" : trendDir === "down" ? "↘ спад" : "→ плато"}
                      </span>
                    </div>
                  </GlowCard>
                );
              })()}

              {/* 3) Exercise Status */}
              {(monthAnalytics.statusCounts.progress > 0 || monthAnalytics.statusCounts.stagnation > 0 || monthAnalytics.statusCounts.regress > 0) && (
                <GlowCard glow="orange" glowPosition="20% 50%" className="p-4 space-y-3" data-testid="month-exercise-status">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
                      <Activity className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">Статус упражнений</h3>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-primary/[0.06] border border-primary/15 p-3 text-center space-y-1">
                      <span className="text-2xl font-display font-bold text-primary block">{monthAnalytics.statusCounts.progress}</span>
                      <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Рост</span>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                      <span className="text-2xl font-display font-bold text-yellow-400 block">{monthAnalytics.statusCounts.stagnation}</span>
                      <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Застой</span>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                      <span className="text-2xl font-display font-bold text-red-400 block">{monthAnalytics.statusCounts.regress}</span>
                      <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Регресс</span>
                    </div>
                  </div>
                  {monthAnalytics.exerciseStatuses.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      {monthAnalytics.exerciseStatuses.map(es => (
                        <div key={es.key} className="flex items-center justify-between py-1">
                          <span className="text-xs text-white truncate flex-1">{es.name}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={clsx("text-xs font-bold",
                              es.status === "progress" ? "text-primary" : es.status === "regress" ? "text-red-400" : "text-yellow-400"
                            )}>
                              {es.delta > 0 ? "+" : ""}{es.delta}%
                            </span>
                            {es.status === "progress" ? <ArrowUpRight className="w-3 h-3 text-primary" /> :
                             es.status === "regress" ? <ArrowDownRight className="w-3 h-3 text-red-400" /> :
                             <Target className="w-3 h-3 text-yellow-400" />}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </GlowCard>
              )}

              {/* 4) Month Conclusion */}
              <InsightCard insights={monthAnalytics.insights} title="Вывод месяца" />
            </div>
          )}

          {/* ====== 3 MONTHS VIEW ====== */}
          {analyticsPeriod === "3months" && threeMonthAnalytics && (
            <div className="space-y-4">
              {/* 1) System Status */}
              <div className={clsx(
                "rounded-2xl p-5 space-y-2",
                threeMonthAnalytics.systemStatus === "works" ? "bg-primary/[0.06] border border-primary/20" :
                threeMonthAnalytics.systemStatus === "unstable" ? "bg-yellow-500/[0.06] border border-yellow-500/20" :
                "bg-red-500/[0.06] border border-red-500/20"
              )} data-testid="3m-system-status">
                <div className="flex items-center gap-3">
                  {threeMonthAnalytics.systemStatus === "works" ? (
                    <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center"><ShieldCheck className="w-5 h-5 text-primary" /></div>
                  ) : threeMonthAnalytics.systemStatus === "unstable" ? (
                    <div className="w-10 h-10 rounded-xl bg-yellow-500/15 flex items-center justify-center"><ShieldAlert className="w-5 h-5 text-yellow-400" /></div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center"><ShieldX className="w-5 h-5 text-red-400" /></div>
                  )}
                  <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Система тренировок</h3>
                    <span className={clsx("text-2xl font-display font-bold block",
                      threeMonthAnalytics.systemStatus === "works" ? "text-primary" :
                      threeMonthAnalytics.systemStatus === "unstable" ? "text-yellow-400" : "text-red-400"
                    )}>
                      {threeMonthAnalytics.systemStatus === "works" ? "Работает" :
                       threeMonthAnalytics.systemStatus === "unstable" ? "Нестабильно" : "Разваливается"}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{threeMonthAnalytics.systemLabel}</p>
              </div>

              {/* 2) Trend Chart - 3 points */}
              {(() => {
                const vols = threeMonthAnalytics.bucketVolumes;
                const labels = threeMonthAnalytics.monthLabels;
                const maxV = Math.max(...vols, 1);
                const W = 300;
                const H = 100;
                const padX = 40;
                const padY = 16;
                const chartW = W - padX * 2;
                const chartH = H - padY * 2;
                const pts = vols.map((v, i) => ({
                  x: padX + (i / 2) * chartW,
                  y: padY + chartH - (v / maxV) * chartH,
                  v,
                }));
                const pathD = `M ${pts[0].x} ${pts[0].y} C ${pts[0].x + chartW * 0.2} ${pts[0].y}, ${pts[1].x - chartW * 0.2} ${pts[1].y}, ${pts[1].x} ${pts[1].y} C ${pts[1].x + chartW * 0.2} ${pts[1].y}, ${pts[2].x - chartW * 0.2} ${pts[2].y}, ${pts[2].x} ${pts[2].y}`;
                const areaD = `${pathD} L ${pts[2].x} ${padY + chartH} L ${pts[0].x} ${padY + chartH} Z`;
                const gradId = "trend3m";
                const lineColor = threeMonthAnalytics.trendDirection === "up" ? "hsl(158,64%,52%)" : threeMonthAnalytics.trendDirection === "down" ? "hsl(0,72%,60%)" : "hsl(45,93%,60%)";

                return (
                  <GlowCard glow="purple" glowPosition="50% 80%" className="p-4 space-y-2" data-testid="3m-trend-chart">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Тренд за 3 месяца</h3>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: `${H}px` }}>
                      <defs>
                        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={lineColor} stopOpacity="0.25" />
                          <stop offset="100%" stopColor={lineColor} stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d={areaD} fill={`url(#${gradId})`} />
                      <path d={pathD} fill="none" stroke={lineColor} strokeWidth="2.5" strokeLinecap="round" />
                      {pts.map((p, i) => (
                        <g key={i}>
                          <circle cx={p.x} cy={p.y} r={i === 2 ? 5 : 3.5} fill={lineColor} stroke="rgba(0,0,0,0.4)" strokeWidth="1.5" />
                          <text x={p.x} y={p.y - 10} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
                            {p.v >= 1000 ? `${(p.v / 1000).toFixed(1)}т` : p.v}
                          </text>
                          <text x={p.x} y={padY + chartH + 13} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="8" fontWeight="bold" fontFamily="sans-serif">
                            {labels[i]}
                          </text>
                        </g>
                      ))}
                    </svg>
                    <div className="text-center">
                      <span className={clsx("text-xs font-bold",
                        threeMonthAnalytics.trendDirection === "up" ? "text-primary" :
                        threeMonthAnalytics.trendDirection === "down" ? "text-red-400" : "text-yellow-400"
                      )}>
                        {threeMonthAnalytics.trendDirection === "up" ? "↗ рост" :
                         threeMonthAnalytics.trendDirection === "down" ? "↘ спад" : "→ плато"}
                      </span>
                    </div>
                  </GlowCard>
                );
              })()}

              {/* 3) Stability */}
              <GlowCard glow="green" glowPosition="80% 50%" className="p-4 space-y-3" data-testid="3m-stability">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Стабильность</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block">{threeMonthAnalytics.avgPerMonth}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Трен / мес</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", threeMonthAnalytics.maxGap >= 10 ? "text-red-400" : "text-white")}>
                      {threeMonthAnalytics.maxGap}
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Макс перерыв дн</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block">{threeMonthAnalytics.avgSeriesWithoutRegress}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Серия без спада</span>
                  </div>
                </div>
              </GlowCard>

              {/* 4) Drivers */}
              {threeMonthAnalytics.drivers.length > 0 && (
                <GlowCard glow="emerald" glowPosition="10% 30%" className="p-4 space-y-3" data-testid="3m-drivers">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
                      <TrendingUp className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">Драйверы прогресса</h3>
                  </div>
                  <div className="space-y-2">
                    {threeMonthAnalytics.drivers.map(d => (
                      <div key={d.name} className="flex items-center justify-between py-1.5">
                        <span className="text-sm text-white">{d.name}</span>
                        <span className="text-sm font-bold text-primary">↑ +{d.delta}%</span>
                      </div>
                    ))}
                  </div>
                </GlowCard>
              )}

              {/* 5) Risks */}
              <GlowCard glow="red" glowPosition="80% 30%" className="p-4 space-y-3" data-testid="3m-risks">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-red-500/10 flex items-center justify-center">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  </div>
                  <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">Риски</h3>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", threeMonthAnalytics.noGrowthPct >= 50 ? "text-red-400" : "text-white")}>
                      {threeMonthAnalytics.noGrowthPct}%
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Без роста</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", threeMonthAnalytics.emptyPct >= 25 ? "text-red-400" : "text-white")}>
                      {threeMonthAnalytics.emptyPct}%
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Пустые трен.</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", threeMonthAnalytics.noisePct >= 35 ? "text-red-400" : "text-white")}>
                      {threeMonthAnalytics.noisePct}%
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Шум упр.</span>
                  </div>
                </div>
              </GlowCard>

              {/* 6) Insight */}
              <InsightCard insights={threeMonthAnalytics.insights} title="Вывод за 3 месяца" />
            </div>
          )}

          {/* ====== YEAR VIEW ====== */}
          {analyticsPeriod === "year" && yearAnalytics && (
            <div className="space-y-4">
              {/* 1) Year Summary */}
              <GlowCard glow="green" glowPosition="80% 30%" className="p-4 space-y-3" data-testid="year-summary">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Итог года</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-primary/[0.06] border border-primary/15 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-primary block" data-testid="text-year-workouts">{yearAnalytics.totalWorkouts}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Тренировок</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block" data-testid="text-year-active-months">{yearAnalytics.activeMonths}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Активных мес.</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block" data-testid="text-year-streak">{yearAnalytics.bestWeekStreak}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Макс серия</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", yearAnalytics.longestBreak >= 14 ? "text-red-400" : "text-white")} data-testid="text-year-break">
                      {yearAnalytics.longestBreak}
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Макс перерыв дн</span>
                  </div>
                </div>
              </GlowCard>

              {/* 2) Year Cycles - chart with metric switcher */}
              <GlowCard glow="blue" glowPosition="50% 50%" className="p-4 space-y-3" data-testid="year-cycles">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Циклы года</h3>
                <div className="flex bg-white/[0.03] p-0.5 rounded-lg border border-white/5" data-testid="year-chart-switcher">
                  {([
                    { id: "workouts" as const, label: "Тренировки" },
                    { id: "load" as const, label: "Нагрузка" },
                    { id: "progress" as const, label: "Прогресс" },
                  ]).map(m => (
                    <button
                      key={m.id}
                      onClick={() => setYearChartMetric(m.id)}
                      className={clsx(
                        "flex-1 py-1.5 text-[9px] font-bold uppercase tracking-widest rounded-md transition-all",
                        yearChartMetric === m.id ? "bg-primary/15 text-primary" : "text-muted-foreground"
                      )}
                      data-testid={`button-year-metric-${m.id}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {(() => {
                  const entries = yearAnalytics.monthEntries;
                  const vals = entries.map(m =>
                    yearChartMetric === "workouts" ? m.workoutsCount :
                    yearChartMetric === "load" ? m.totalLoad : m.progressCount
                  );
                  const maxV = Math.max(...vals, 1);
                  const bestIdx = vals.indexOf(Math.max(...vals));
                  const nonZeroVals = vals.filter(v => v > 0);
                  const worstIdx = nonZeroVals.length > 0 ? vals.indexOf(Math.min(...nonZeroVals)) : -1;

                  const W = 340;
                  const H = 120;
                  const padX = 24;
                  const padY = 20;
                  const chartW = W - padX * 2;
                  const chartH = H - padY * 2;

                  const pts = vals.map((v, i) => ({
                    x: padX + (i / 11) * chartW,
                    y: padY + chartH - (v / maxV) * chartH,
                    v,
                  }));

                  // Build smooth bezier path through 12 points
                  let pathD = `M ${pts[0].x} ${pts[0].y}`;
                  for (let i = 1; i < pts.length; i++) {
                    const cp1x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * 0.4;
                    const cp1y = pts[i - 1].y;
                    const cp2x = pts[i].x - (pts[i].x - pts[i - 1].x) * 0.4;
                    const cp2y = pts[i].y;
                    pathD += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pts[i].x} ${pts[i].y}`;
                  }
                  const areaD = `${pathD} L ${pts[pts.length - 1].x} ${padY + chartH} L ${pts[0].x} ${padY + chartH} Z`;

                  // Determine trend from first half avg vs second half avg
                  const firstHalf = vals.slice(0, 6).reduce((a, b) => a + b, 0);
                  const secondHalf = vals.slice(6).reduce((a, b) => a + b, 0);
                  const trendDir = secondHalf > firstHalf * 1.1 ? "up" : secondHalf < firstHalf * 0.9 ? "down" : "flat";
                  const lineColor = trendDir === "up" ? "hsl(158,64%,52%)" : trendDir === "down" ? "hsl(0,72%,60%)" : "hsl(45,93%,60%)";
                  const gradId = "trendYear";

                  const fmtVal = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}т` : `${v}`;

                  return (
                    <div className="space-y-2">
                      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: `${H}px` }} data-testid="year-trend-svg">
                        <defs>
                          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={lineColor} stopOpacity="0.2" />
                            <stop offset="100%" stopColor={lineColor} stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <path d={areaD} fill={`url(#${gradId})`} />
                        <path d={pathD} fill="none" stroke={lineColor} strokeWidth="2" strokeLinecap="round" />
                        {pts.map((p, i) => {
                          const isBest = i === bestIdx && p.v > 0;
                          const isWorst = i === worstIdx && nonZeroVals.length > 1;
                          const showLabel = isBest || isWorst || i === 0 || i === 11;
                          return (
                            <g key={i}>
                              <circle
                                cx={p.x} cy={p.y}
                                r={isBest || isWorst ? 4.5 : 2.5}
                                fill={isBest ? "hsl(158,64%,52%)" : isWorst ? "hsl(0,72%,60%)" : lineColor}
                                stroke="rgba(0,0,0,0.4)"
                                strokeWidth={isBest || isWorst ? 1.5 : 0.5}
                              />
                              {showLabel && (
                                <text x={p.x} y={p.y - 8} textAnchor="middle" fill={isBest ? "hsl(158,64%,52%)" : isWorst ? "hsl(0,72%,60%)" : "white"} fontSize="8" fontWeight="bold" fontFamily="sans-serif">
                                  {fmtVal(p.v)}
                                </text>
                              )}
                              <text x={p.x} y={padY + chartH + 12} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="7" fontWeight="bold" fontFamily="sans-serif">
                                {entries[i].label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                      <div className="text-center">
                        <span className={clsx("text-xs font-bold",
                          trendDir === "up" ? "text-primary" : trendDir === "down" ? "text-red-400" : "text-yellow-400"
                        )}>
                          {trendDir === "up" ? "↗ рост за год" : trendDir === "down" ? "↘ спад за год" : "→ плато за год"}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </GlowCard>

              {/* 3) System Stability */}
              <GlowCard glow="purple" glowPosition="20% 80%" className="p-4 space-y-3" data-testid="year-stability">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Стабильность системы</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block" data-testid="text-year-freq">{yearAnalytics.avgFrequency}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Трен / 7 дн</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", yearAnalytics.rhythmPct >= 70 ? "text-primary" : yearAnalytics.rhythmPct >= 50 ? "text-yellow-400" : "text-red-400")} data-testid="text-year-rhythm">
                      {yearAnalytics.rhythmPct}%
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Ритм</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", yearAnalytics.breakdowns >= 4 ? "text-red-400" : yearAnalytics.breakdowns >= 2 ? "text-yellow-400" : "text-white")} data-testid="text-year-breakdowns">
                      {yearAnalytics.breakdowns}
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Срывы</span>
                  </div>
                </div>
              </GlowCard>

              {/* 4) Exercise Results */}
              {(yearAnalytics.top3.length > 0 || yearAnalytics.bottom3.length > 0 || yearAnalytics.mostStable) && (
                <GlowCard glow="orange" glowPosition="80% 50%" className="p-4 space-y-3" data-testid="year-exercises">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Результат года</h3>
                  {yearAnalytics.top3.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[9px] text-primary uppercase tracking-widest font-bold">Топ-3 прогресса</span>
                      {yearAnalytics.top3.map((e, i) => (
                        <div key={e.name} className="flex items-center justify-between py-1.5">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="text-xs font-bold text-primary/50 w-5 shrink-0">#{i + 1}</span>
                            <span className="text-sm text-white truncate">{e.name}</span>
                          </div>
                          <span className="text-sm font-bold text-primary shrink-0">↑ +{e.delta}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {yearAnalytics.bottom3.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      <span className="text-[9px] text-red-400 uppercase tracking-widest font-bold">Топ-3 регресса</span>
                      {yearAnalytics.bottom3.map((e, i) => (
                        <div key={e.name} className="flex items-center justify-between py-1.5">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="text-xs font-bold text-red-400/50 w-5 shrink-0">#{i + 1}</span>
                            <span className="text-sm text-white truncate">{e.name}</span>
                          </div>
                          <span className="text-sm font-bold text-red-400 shrink-0">↓ {e.delta}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {yearAnalytics.mostStable && (
                    <div className="pt-2 border-t border-white/5">
                      <span className="text-[9px] text-yellow-400 uppercase tracking-widest font-bold">Самое стабильное</span>
                      <div className="flex items-center justify-between py-1.5 mt-1">
                        <span className="text-sm text-white">{yearAnalytics.mostStable.name}</span>
                        <span className="text-sm font-bold text-yellow-400">{yearAnalytics.mostStable.avgAbsChange}% вариация</span>
                      </div>
                    </div>
                  )}
                </GlowCard>
              )}

              {/* 5) Obstacles */}
              <GlowCard glow="red" glowPosition="20% 30%" className="p-4 space-y-3" data-testid="year-obstacles">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-red-500/10 flex items-center justify-center">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  </div>
                  <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">Что мешало</h3>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", yearAnalytics.noisePct >= 40 ? "text-red-400" : "text-white")} data-testid="text-year-noise">
                      {yearAnalytics.noisePct}%
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Шум упр.</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", yearAnalytics.emptyPeriods >= 3 ? "text-red-400" : "text-white")} data-testid="text-year-empty-periods">
                      {yearAnalytics.emptyPeriods}
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Пустые мес.</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block", yearAnalytics.baseSkips >= 5 ? "text-red-400" : "text-white")} data-testid="text-year-base-skips">
                      {yearAnalytics.baseSkips}
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Пропуски базы</span>
                  </div>
                </div>
              </GlowCard>

              {/* 6) Year Conclusion */}
              <InsightCard insights={yearAnalytics.insights} title="Вывод года" />

              {/* 7) Focus for next year */}
              <GlowCard glow="emerald" glowPosition="50% 50%" className="p-4 space-y-2" data-testid="year-focus">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Crosshair className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">Фокус на следующий год</h3>
                </div>
                <p className="text-sm text-white leading-relaxed" data-testid="text-year-focus-advice">{yearAnalytics.focusAdvice}</p>
              </GlowCard>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

function ProgressLineChart({ data, unit, color }: { data: { date: string; value: number }[]; unit: string; color: string }) {
  if (data.length < 2) return null;
  const W = 340;
  const H = 80;
  const pad = 8;
  const chartW = W - pad * 2;
  const chartH = H - pad * 2;
  const maxV = Math.max(...data.map(d => d.value));
  const minV = Math.min(...data.map(d => d.value));
  const range = maxV - minV || 1;

  const points = data.map((d, i) => ({
    x: pad + (i / (data.length - 1)) * chartW,
    y: pad + chartH - ((d.value - minV) / range) * chartH,
    value: d.value,
  }));

  const pathD = points.map((p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const cpx1 = prev.x + (p.x - prev.x) * 0.4;
    const cpx2 = prev.x + (p.x - prev.x) * 0.6;
    return `C ${cpx1} ${prev.y}, ${cpx2} ${p.y}, ${p.x} ${p.y}`;
  }).join(" ");

  const gradId = `pg-${Math.random().toString(36).slice(2, 8)}`;
  const last = points[points.length - 1];
  const first = points[0];
  const areaD = `${pathD} L ${last.x} ${pad + chartH} L ${first.x} ${pad + chartH} Z`;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: `${H}px` }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#${gradId})`} />
        <path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={i === points.length - 1 ? 4 : 2.5} fill={color} stroke="rgba(0,0,0,0.3)" strokeWidth="1" />
        ))}
      </svg>
      <div className="flex justify-between text-[8px] text-muted-foreground font-mono px-1 mt-0.5">
        <span>{first.value}{unit}</span>
        <span className="text-primary font-bold">{last.value}{unit}</span>
      </div>
    </div>
  );
}

function ComparisonMetric({ label, current, delta, unit }: { label: string; current: string; delta: number; unit: string }) {
  return (
    <div className="text-center space-y-1">
      <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">{label}</span>
      <span className="text-sm font-display font-bold text-white block">{current}</span>
      {delta !== 0 && (
        <div className="flex items-center justify-center gap-0.5">
          {delta > 0 ? <ArrowUpRight className="w-3 h-3 text-primary" /> : <ArrowDownRight className="w-3 h-3 text-red-400" />}
          <span className={clsx("text-[10px] font-bold", delta > 0 ? "text-primary" : "text-red-400")}>
            {delta > 0 ? "+" : ""}{delta}{unit}
          </span>
        </div>
      )}
    </div>
  );
}

export default function Sport() {
  const { workouts, createWorkout, deleteWorkout, updateWorkout, getExerciseHistory, getExerciseProgressByKey } = useWorkouts();
  const { requireAuth, isAuthed } = useAuth();
  const [activeTab, setActiveTab] = useState<"history" | "adding" | "analytics">("history");
  
  const [plan, setPlan] = useState("");
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);

  useEffect(() => {
    const savedPlan = localStorage.getItem("workout_plan") || "";
    setPlan(savedPlan);
  }, []);

  const savePlan = () => {
    localStorage.setItem("workout_plan", plan);
    setIsEditingPlan(false);
  };
  
  const [editingWorkoutId, setEditingWorkoutId] = useState<number | null>(null);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  
  const [currentExName, setCurrentExName] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [currentSets, setCurrentSets] = useState<ExerciseSet[]>([]);
  const [newReps, setNewReps] = useState("");
  const [newWeight, setNewWeight] = useState("");

  const [expandedWorkoutId, setExpandedWorkoutId] = useState<number | null>(null);

  const handleAddSet = () => {
    if (newReps && newWeight) {
      setCurrentSets([...currentSets, { reps: newReps, weight: newWeight }]);
      setNewReps("");
    }
  };

  const handleAddExercise = () => {
    if (currentExName.trim() && currentSets.length > 0) {
      setExercises([...exercises, { name: currentExName.trim(), sets: currentSets }]);
      setCurrentExName("");
      setCurrentSets([]);
      setNewReps("");
      setNewWeight("");
    }
  };

  const handleSaveWorkout = () => {
    if (exercises.length > 0) {
      requireAuth(() => {
        const exerciseData = exercises.map(ex => ({
          name: ex.name,
          details: ex.sets.map(s => `${s.reps}x${s.weight}кг`).join(", ")
        }));

        if (editingWorkoutId) {
          updateWorkout(editingWorkoutId, exerciseData, date);
        } else {
          createWorkout(exerciseData, date);
        }
        
        resetAddingState();
        setActiveTab("history");
      });
    }
  };

  const resetAddingState = () => {
    setEditingWorkoutId(null);
    setExercises([]);
    setCurrentExName("");
    setCurrentSets([]);
    setNewReps("");
    setNewWeight("");
    setDate(new Date().toISOString().split("T")[0]);
  };

  const startEditWorkout = (e: React.MouseEvent, workout: any) => {
    e.stopPropagation();
    setEditingWorkoutId(workout.id);
    setDate(workout.date);
    
    const parsedExs = JSON.parse(workout.exercises).map((ex: any) => {
      const sets = ex.details.split(", ").map((s: string) => {
        const separator = s.includes("@") ? "@" : "x";
        const [reps, rest] = s.split(separator);
        const weight = rest.replace("кг", "");
        return { reps, weight };
      });
      return { name: ex.name, sets };
    });
    
    setExercises(parsedExs);
    setActiveTab("adding");
  };

  const handleDeleteWorkout = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Удалить эту тренировку?")) {
      deleteWorkout(id);
      if (expandedWorkoutId === id) setExpandedWorkoutId(null);
    }
  };

  const exerciseHistory = getExerciseHistory();

  return (
    <Layout title="Спорт">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold mb-4">Тренировки</h1>
        {activeTab === "history" && (
          <div className="flex flex-col gap-3">
            <button
              onClick={() => setActiveTab("analytics")}
              className="w-full bg-primary/10 border border-primary/20 hover:bg-primary/20 px-5 py-4 rounded-2xl text-base font-bold text-primary transition-colors flex items-center justify-center gap-2"
              data-testid="button-sport-analytics"
            >
              <BarChart3 className="w-5 h-5" />
              Аналитика
            </button>
            <button
              onClick={() => { resetAddingState(); setActiveTab("adding"); }}
              className="w-full btn-primary px-5 py-4 text-base flex items-center justify-center gap-2"
              data-testid="button-add-workout"
            >
              <Plus className="w-5 h-5" />
              Добавить тренировку
            </button>
          </div>
        )}
      </div>

      {/* Workout Plan Panel */}
      {activeTab === "history" && (
      <div className="mb-8">
        <motion.div 
          layout
          className={clsx(
            "relative group overflow-hidden rounded-3xl transition-all duration-500",
            isEditingPlan 
              ? "bg-white/10 border border-white/20 shadow-2xl shadow-primary/10" 
              : "bg-gradient-to-br from-white/5 to-transparent border border-white/5 hover:border-primary/20 hover:bg-white/10"
          )}
        >
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/10 blur-[60px] rounded-full pointer-events-none" />
          
          <div 
            className="relative p-5 cursor-pointer"
            onClick={() => {
              if (!isEditingPlan) {
                setIsCollapsed(!isCollapsed);
              }
            }}
          >
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20">
                  <ClipboardList className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/60 block leading-none mb-1">Тренировочный</span>
                  <span className="text-xs font-bold uppercase tracking-widest text-white leading-none">План тренировок</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {isEditingPlan ? (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      savePlan();
                    }} 
                    className="h-8 px-3 rounded-lg bg-primary text-black flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20 text-[10px] font-bold uppercase tracking-widest"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Сохранить
                  </button>
                ) : (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditingPlan(true);
                      setIsCollapsed(false);
                    }} 
                    className="h-8 px-3 rounded-lg bg-white/5 text-muted-foreground hover:text-white hover:bg-white/10 flex items-center gap-2 transition-all text-[10px] font-bold uppercase tracking-widest"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Изменить
                  </button>
                )}
              </div>
            </div>
            
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                {isEditingPlan ? (
                  <textarea
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                    placeholder="Расскажите о своих тренировочных целях..."
                    className="w-full bg-black/20 rounded-2xl border border-white/10 focus:border-primary/50 focus:ring-0 text-sm text-white resize-none min-h-[120px] p-4 placeholder:text-white/10 transition-all font-light leading-relaxed"
                    autoFocus
                  />
                ) : (
                  <div 
                    className="cursor-pointer group/content" 
                    onClick={() => setIsEditingPlan(true)}
                  >
                    {plan ? (
                      <div className="relative">
                        <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap font-light pl-1">
                          {plan}
                        </p>
                        <div className="absolute -left-3 top-0 bottom-0 w-1 bg-primary/30 rounded-full opacity-0 group-hover/content:opacity-100 transition-opacity" />
                      </div>
                    ) : (
                      <div className="py-4 text-center border-2 border-dashed border-white/5 rounded-2xl hover:border-primary/20 transition-colors">
                        <p className="text-xs text-white/20 font-medium tracking-wide uppercase">Нажмите, чтобы составить план</p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
      )}

      <AnimatePresence mode="wait">
        {activeTab === "analytics" ? (
          <SportAnalytics
            workouts={workouts}
            exerciseHistory={exerciseHistory}
            getExerciseProgressByKey={getExerciseProgressByKey}
            onClose={() => setActiveTab("history")}
          />
        ) : activeTab === "adding" ? (
          <motion.div
            key="adding"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6 glass-panel p-6 rounded-2xl border-primary/20 mb-8"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-display font-bold">
                {editingWorkoutId ? "Редактировать" : "Новая тренировка"}
              </h2>
              <button onClick={() => setActiveTab("history")} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">Дата</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-minimal"
                />
              </div>

              <div className="space-y-4 p-4 bg-white/5 rounded-xl border border-white/5 relative">
                <h3 className="text-sm font-bold uppercase tracking-widest">Упражнение</h3>
                <div className="relative">
                  <input
                    value={currentExName}
                    onChange={(e) => {
                      setCurrentExName(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    placeholder="Название упражнения"
                    className="input-minimal w-full"
                    data-testid="input-exercise-name"
                  />
                  
                  <AnimatePresence>
                    {showSuggestions && (() => {
                      const q = currentExName.toLowerCase().replace(/ё/g, "е").trim();
                      const filtered = exerciseHistory.filter(h =>
                        (!q || h.name.toLowerCase().replace(/ё/g, "е").includes(q)) &&
                        h.name.toLowerCase() !== currentExName.toLowerCase()
                      );
                      return filtered.length > 0 ? (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute z-50 left-0 right-0 mt-2 bg-black border border-white/10 rounded-xl shadow-2xl overflow-hidden divide-y divide-white/5"
                        >
                          {filtered.slice(0, 5).map((h) => (
                            <button
                              key={h.key}
                              onClick={() => {
                                setCurrentExName(h.name);
                                setShowSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-3 text-sm hover:bg-primary/10 hover:text-primary transition-colors text-white/70"
                              data-testid={`suggestion-${h.key}`}
                            >
                              {h.name}
                            </button>
                          ))}
                        </motion.div>
                      ) : null;
                    })()}
                  </AnimatePresence>
                </div>
                
                {currentSets.length > 0 && (
                  <div className="space-y-2 py-2">
                    {currentSets.map((s, idx) => (
                      <div key={idx} className="flex justify-between text-sm bg-white/5 p-2 rounded-lg">
                        <span className="text-muted-foreground">Подход {idx + 1}</span>
                        <span className="font-bold text-primary">{s.reps} x {s.weight}кг</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    placeholder="Вес (кг)"
                    className="input-minimal"
                  />
                  <input
                    type="number"
                    value={newReps}
                    onChange={(e) => setNewReps(e.target.value)}
                    placeholder="Повторы"
                    className="input-minimal"
                  />
                </div>
                
                <button
                  onClick={handleAddSet}
                  disabled={!newReps || !newWeight}
                  className="w-full py-2 border border-primary/20 text-primary rounded-xl text-xs font-bold uppercase hover:bg-primary/5 transition-colors disabled:opacity-50"
                >
                  Добавить подход
                </button>

                <button
                  onClick={() => {
                    handleAddExercise();
                    setShowSuggestions(false);
                  }}
                  disabled={!currentExName.trim() || currentSets.length === 0}
                  className="w-full py-3 bg-white/10 rounded-xl text-sm font-bold hover:bg-white/20 transition-colors disabled:opacity-50"
                >
                  Завершить упражнение
                </button>
              </div>
            </div>

            {exercises.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-white/5">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-4">Выполнено</h3>
                {exercises.map((ex, i) => (
                  <div key={i} className="bg-white/5 p-4 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">{ex.name}</span>
                      <button 
                        onClick={() => setExercises(exercises.filter((_, idx) => idx !== i))}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {ex.sets.map((s, si) => `${s.reps}x${s.weight}кг`).join(", ")}
                    </div>
                  </div>
                ))}
                
                <button
                  onClick={handleSaveWorkout}
                  className="w-full btn-primary py-4 mt-6 flex items-center justify-center gap-2 relative"
                >
                  <Check className="w-5 h-5" />
                  {editingWorkoutId ? "Обновить тренировку" : "Сохранить тренировку"}
                  {!isAuthed && (
                    <span className="absolute -top-2 -right-2 bg-white/10 backdrop-blur-sm text-[9px] text-white/60 px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/10">
                      <Lock className="w-2.5 h-2.5" /> Аккаунт
                    </span>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {workouts.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-10" />
                <p>Пока нет тренировок</p>
              </div>
            ) : (
              workouts.map((workout) => {
                const isExpanded = expandedWorkoutId === workout.id;
                const exList = JSON.parse(workout.exercises) as any[];
                
                return (
                  <div
                    key={workout.id}
                    onClick={() => setExpandedWorkoutId(isExpanded ? null : workout.id)}
                    className={clsx(
                      "p-5 glass-panel rounded-2xl border-white/5 hover:border-white/10 transition-all cursor-pointer",
                      isExpanded && "border-primary/40 bg-primary/5 shadow-lg shadow-primary/5"
                    )}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-display font-bold text-lg">
                          {new Date(workout.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                        </p>
                        <p className="text-muted-foreground text-xs uppercase tracking-widest mt-0.5">
                          {new Date(workout.date).toLocaleDateString('ru-RU', { weekday: 'long' })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => startEditWorkout(e, workout)}
                          className="p-2 text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteWorkout(e, workout.id)}
                          className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                       <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                         {exList.length} упражнений
                       </span>
                       {isExpanded ? <ChevronUp className="w-4 h-4 opacity-20" /> : <ChevronDown className="w-4 h-4 opacity-20" />}
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="pt-6 mt-4 border-t border-white/5 space-y-4">
                            {exList.map((ex, idx) => (
                              <div key={idx} className="space-y-1">
                                <p className="font-bold text-sm text-white">{ex.name}</p>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  {ex.details.split(", ").map((set: string, si: number) => (
                                    <span key={si} className="inline-block bg-white/5 px-2 py-0.5 rounded mr-1 mb-1">
                                      {set}
                                    </span>
                                  ))}
                                </p>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
