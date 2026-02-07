import { useState, useEffect, useMemo } from "react";
import { useWorkouts } from "@/hooks/use-workouts";
import { Layout } from "@/components/Layout";
import {
  Plus, Dumbbell, X, Check, Trash2, Edit2, ChevronDown, ChevronUp,
  ClipboardList, Save, Trophy, TrendingUp, ArrowUpRight, ArrowDownRight,
  Calendar, BarChart3, Flame, Target, Weight, Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";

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

function generate3MonthInsight(data: { monthlyWorkouts: number[]; monthlyVolumes: number[]; growthMonths: number; declineMonths: number; drivers: string[]; blockers: string[] }): string[] {
  const insights: string[] = [];
  const { growthMonths, declineMonths, drivers, blockers } = data;

  if (growthMonths >= 2) {
    insights.push("Устойчивый рост — система работает");
  } else if (growthMonths === 1 && declineMonths === 1) {
    insights.push("Прогресс нестабилен — были провалы");
  } else if (declineMonths >= 2) {
    insights.push("Спад — программа требует пересмотра");
  }

  if (drivers.length > 0 && drivers.length <= 2) {
    insights.push(`Рост держится за счёт ${drivers.length} упражнений`);
  }
  if (blockers.length > 0) {
    insights.push(`${blockers.length} упражнений тормозят прогресс`);
  }

  if (insights.length === 0) insights.push("Продолжайте текущий курс");
  return insights.slice(0, 2);
}

function generateYearInsight(data: { totalWorkouts: number; avgPerMonth: number; maxStreak: number; bestMonth: string; worstMonth: string }): string[] {
  const insights: string[] = [];
  const { avgPerMonth, maxStreak } = data;

  if (avgPerMonth >= 12) {
    insights.push("Стабильная система — тренировки регулярны");
  } else if (avgPerMonth >= 8) {
    insights.push("Тренировки достаточно регулярны, но есть пропуски");
  } else {
    insights.push("Тренировки нерегулярны — нужна дисциплина");
  }

  if (maxStreak >= 14) {
    insights.push("Хорошая серия без пропусков");
  }

  if (insights.length === 0) insights.push("Данных для детального вывода пока мало");
  return insights.slice(0, 2);
}

function StatCard({ icon, iconColor, iconBg, value, label, testId }: { icon: any; iconColor: string; iconBg: string; value: string | number; label: string; testId?: string }) {
  const Icon = icon;
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-1.5">
      <div className={clsx("w-8 h-8 rounded-xl flex items-center justify-center", iconBg)}>
        <Icon className={clsx("w-4 h-4", iconColor)} />
      </div>
      <span className="text-2xl font-display font-bold text-white block" data-testid={testId}>{value}</span>
      <span className="text-[9px] text-muted-foreground uppercase tracking-widest block">{label}</span>
    </div>
  );
}

function BarChartBlock({ data, title, testId }: { data: { label: string; value: number }[]; title: string; testId?: string }) {
  const maxVal = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid={testId}>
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
    </div>
  );
}

function InsightCard({ insights, title }: { insights: string[]; title: string }) {
  return (
    <div className="rounded-2xl border border-primary/15 bg-primary/[0.04] p-4 space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
          <Zap className="w-3.5 h-3.5 text-primary" />
        </div>
        <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">{title}</h3>
      </div>
      {insights.map((ins, i) => (
        <p key={i} className="text-sm text-muted-foreground leading-relaxed">{ins}</p>
      ))}
    </div>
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
      label: `Нед ${i + 1}`,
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

    const monthBuckets: { workouts: any[]; volume: number; intensity: number }[] = [];
    for (let i = 2; i >= 0; i--) {
      const monthEnd = isoShift(todayISO, -i * 30);
      const monthStart = isoShift(monthEnd, -29);
      const mWorkouts = filtered.filter(w => w.date >= monthStart && w.date <= monthEnd);
      let vol = 0;
      let maxW = 0;
      mWorkouts.forEach(w => {
        vol += getWorkoutVolume(w);
        try {
          const exList = JSON.parse(w.exercises);
          exList.forEach((ex: any) => {
            parseSets(ex.details).forEach(s => { if (s.weight > maxW) maxW = s.weight; });
          });
        } catch {}
      });
      monthBuckets.push({ workouts: mWorkouts, volume: Math.round(vol), intensity: maxW });
    }

    const avgWorkoutsPerMonth = Math.round(filtered.length / 3 * 10) / 10;

    const avgVolumes = monthBuckets.map(m => m.workouts.length > 0 ? m.volume / m.workouts.length : 0);
    const volChange = avgVolumes[0] > 0 ? Math.round(((avgVolumes[2] - avgVolumes[0]) / avgVolumes[0]) * 100) : 0;
    const intensities = monthBuckets.map(m => m.intensity);
    const intChange = intensities[0] > 0 ? Math.round(((intensities[2] - intensities[0]) / intensities[0]) * 100) : 0;

    let growthMonths = 0;
    let declineMonths = 0;
    for (let i = 1; i < monthBuckets.length; i++) {
      if (monthBuckets[i].volume > monthBuckets[i - 1].volume * 1.05) growthMonths++;
      else if (monthBuckets[i].volume < monthBuckets[i - 1].volume * 0.95) declineMonths++;
    }

    const hadDrop = monthBuckets.some((m, i) => i > 0 && m.volume < monthBuckets[i - 1].volume * 0.7);

    const drivers: string[] = [];
    const blockers: string[] = [];
    exerciseHistory.forEach(h => {
      let growthCount = 0;
      let prevVol = 0;
      for (let i = 0; i < 3; i++) {
        const curVol = monthBuckets[i].workouts.reduce((a, w) => a + getExerciseMetric(w, h.key).volume, 0);
        if (i > 0 && curVol > prevVol * 1.05) growthCount++;
        else if (i > 0 && curVol < prevVol * 0.95 && prevVol > 0) {
          if (i === 2) blockers.push(h.name);
        }
        prevVol = curVol;
      }
      if (growthCount >= 2) drivers.push(h.name);
    });

    const monthLabels = monthBuckets.map((_, i) => {
      const d = new Date(todayISO);
      d.setDate(d.getDate() - (2 - i) * 30);
      return getMonthLabel(d.toISOString().split("T")[0]);
    });

    const insights = generate3MonthInsight({
      monthlyWorkouts: monthBuckets.map(m => m.workouts.length),
      monthlyVolumes: monthBuckets.map(m => m.volume),
      growthMonths, declineMonths, drivers, blockers,
    });

    return {
      avgWorkoutsPerMonth, volChange, intChange,
      growthMonths, declineMonths, hadDrop,
      drivers, blockers, monthBuckets, monthLabels, insights,
    };
  }, [filtered, exerciseHistory, analyticsPeriod, todayISO]);

  const yearAnalytics = useMemo(() => {
    if (analyticsPeriod !== "year") return null;

    const totalWorkouts = filtered.length;
    const monthMap = new Map<string, { count: number; volume: number }>();

    for (let i = 11; i >= 0; i--) {
      const d = new Date(todayISO);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthMap.set(key, { count: 0, volume: 0 });
    }

    filtered.forEach(w => {
      const key = w.date.substring(0, 7);
      const existing = monthMap.get(key);
      if (existing) {
        existing.count++;
        existing.volume += getWorkoutVolume(w);
      }
    });

    const monthEntries = Array.from(monthMap.entries()).map(([key, val]) => ({
      key,
      label: getMonthLabel(key + "-01"),
      count: val.count,
      volume: Math.round(val.volume),
    }));

    const activeMonths = monthEntries.filter(m => m.count > 0);
    const avgPerMonth = activeMonths.length > 0 ? Math.round(totalWorkouts / Math.max(activeMonths.length, 1) * 10) / 10 : 0;

    const bestMonth = activeMonths.length > 0 ? activeMonths.reduce((a, b) => a.count > b.count ? a : b) : null;
    const worstMonth = activeMonths.length > 1 ? activeMonths.reduce((a, b) => a.count < b.count ? a : b) : null;

    const maxStreak = getMaxStreak(filtered.map(w => w.date));

    const exerciseGrowth: { name: string; delta: number }[] = [];
    exerciseHistory.forEach(h => {
      const firstHalf = filtered.filter(w => w.date < isoShift(todayISO, -182));
      const secondHalf = filtered.filter(w => w.date >= isoShift(todayISO, -182));
      const firstVol = firstHalf.reduce((a, w) => a + getExerciseMetric(w, h.key).volume, 0);
      const secondVol = secondHalf.reduce((a, w) => a + getExerciseMetric(w, h.key).volume, 0);
      if (firstVol > 0 || secondVol > 0) {
        const delta = firstVol > 0 ? Math.round(((secondVol - firstVol) / firstVol) * 100) : (secondVol > 0 ? 100 : 0);
        exerciseGrowth.push({ name: h.name, delta });
      }
    });

    const sorted = [...exerciseGrowth].sort((a, b) => b.delta - a.delta);
    const top3 = sorted.slice(0, 3).filter(e => e.delta > 0);
    const bottom3 = sorted.slice(-3).filter(e => e.delta < 0).reverse();
    const mostStable = exerciseGrowth.length > 0 ? exerciseGrowth.reduce((a, b) => Math.abs(a.delta) < Math.abs(b.delta) ? a : b) : null;

    const avgFrequency = Math.round(totalWorkouts / 52 * 10) / 10;

    const gapPeriods: string[] = [];
    const sortedDates = Array.from(new Set(filtered.map(w => w.date))).sort();
    for (let i = 1; i < sortedDates.length; i++) {
      const gap = Math.round((new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime()) / 86400000);
      if (gap >= 14) {
        gapPeriods.push(`${formatDateShort(sortedDates[i - 1])} — ${formatDateShort(sortedDates[i])} (${gap} дн)`);
      }
    }

    const insights = generateYearInsight({
      totalWorkouts, avgPerMonth, maxStreak,
      bestMonth: bestMonth?.label || "", worstMonth: worstMonth?.label || "",
    });

    return {
      totalWorkouts, avgPerMonth, bestMonth, worstMonth,
      monthEntries, maxStreak, top3, bottom3, mostStable,
      avgFrequency, gapPeriods, insights,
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
              <div className="grid grid-cols-2 gap-2.5" data-testid="month-summary">
                <StatCard icon={Dumbbell} iconColor="text-primary" iconBg="bg-primary/10" value={monthAnalytics.workoutCount} label="Тренировок" testId="text-month-workouts" />
                <StatCard icon={TrendingUp} iconColor="text-primary" iconBg="bg-primary/10" value={monthAnalytics.statusCounts.progress} label="В прогрессе" testId="text-month-progress" />
                <StatCard icon={ArrowDownRight} iconColor="text-red-400" iconBg="bg-red-500/10" value={monthAnalytics.statusCounts.stagnation + monthAnalytics.statusCounts.regress} label="Без роста / регресс" testId="text-month-no-growth" />
                <StatCard icon={Calendar} iconColor="text-blue-400" iconBg="bg-blue-500/10" value={monthAnalytics.avgDaysBetween || "—"} label="Дней между трен." testId="text-month-stability" />
              </div>

              {(monthAnalytics.statusCounts.progress > 0 || monthAnalytics.statusCounts.stagnation > 0 || monthAnalytics.statusCounts.regress > 0) && (
                <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="month-exercise-status">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Статус упражнений</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <ExerciseStatusBadge status="progress" count={monthAnalytics.statusCounts.progress} />
                    <ExerciseStatusBadge status="stagnation" count={monthAnalytics.statusCounts.stagnation} />
                    <ExerciseStatusBadge status="regress" count={monthAnalytics.statusCounts.regress} />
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
                </div>
              )}

              <BarChartBlock data={monthAnalytics.weeklyChartData} title="Тренд нагрузки по неделям" testId="month-trend-chart" />

              <InsightCard insights={monthAnalytics.insights} title="Вывод месяца" />
            </div>
          )}

          {/* ====== 3 MONTHS VIEW ====== */}
          {analyticsPeriod === "3months" && threeMonthAnalytics && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="3m-overview">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Общий тренд</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center space-y-1">
                    <span className="text-2xl font-display font-bold text-white block">{threeMonthAnalytics.avgWorkoutsPerMonth}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Трен / мес</span>
                  </div>
                  <div className="text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block",
                      threeMonthAnalytics.volChange > 0 ? "text-primary" : threeMonthAnalytics.volChange < 0 ? "text-red-400" : "text-white"
                    )}>
                      {threeMonthAnalytics.volChange > 0 ? "+" : ""}{threeMonthAnalytics.volChange}%
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Объём</span>
                  </div>
                  <div className="text-center space-y-1">
                    <span className={clsx("text-2xl font-display font-bold block",
                      threeMonthAnalytics.intChange > 0 ? "text-primary" : threeMonthAnalytics.intChange < 0 ? "text-red-400" : "text-white"
                    )}>
                      {threeMonthAnalytics.intChange > 0 ? "+" : ""}{threeMonthAnalytics.intChange}%
                    </span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Интенс.</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="3m-stability">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Стабильность</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-primary/10 border border-primary/20 p-3 text-center space-y-1">
                    <span className="text-xl font-display font-bold text-primary block">{threeMonthAnalytics.growthMonths}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Рост</span>
                  </div>
                  <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-center space-y-1">
                    <span className="text-xl font-display font-bold text-red-400 block">{threeMonthAnalytics.declineMonths}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Спад</span>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1">
                    <span className="text-xl font-display font-bold text-white block">{threeMonthAnalytics.hadDrop ? "Да" : "Нет"}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Провал</span>
                  </div>
                </div>
              </div>

              <BarChartBlock
                data={threeMonthAnalytics.monthLabels.map((label, i) => ({
                  label,
                  value: threeMonthAnalytics.monthBuckets[i].volume,
                }))}
                title="Объём по месяцам"
                testId="3m-volume-chart"
              />

              {(threeMonthAnalytics.drivers.length > 0 || threeMonthAnalytics.blockers.length > 0) && (
                <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="3m-drivers">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Упражнения-драйверы</h3>
                  {threeMonthAnalytics.drivers.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[9px] text-primary uppercase tracking-widest font-bold">Рост 2+ месяцев</span>
                      {threeMonthAnalytics.drivers.map(d => (
                        <div key={d} className="flex items-center gap-2 py-1">
                          <ArrowUpRight className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-xs text-white">{d}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {threeMonthAnalytics.blockers.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      <span className="text-[9px] text-red-400 uppercase tracking-widest font-bold">Тормозят прогресс</span>
                      {threeMonthAnalytics.blockers.map(b => (
                        <div key={b} className="flex items-center gap-2 py-1">
                          <ArrowDownRight className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          <span className="text-xs text-white">{b}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <InsightCard insights={threeMonthAnalytics.insights} title="Вывод периода" />
            </div>
          )}

          {/* ====== YEAR VIEW ====== */}
          {analyticsPeriod === "year" && yearAnalytics && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5" data-testid="year-summary">
                <StatCard icon={Dumbbell} iconColor="text-primary" iconBg="bg-primary/10" value={yearAnalytics.totalWorkouts} label="Тренировок" testId="text-year-workouts" />
                <StatCard icon={Calendar} iconColor="text-blue-400" iconBg="bg-blue-500/10" value={yearAnalytics.avgPerMonth} label="В среднем / мес" testId="text-year-avg" />
                {yearAnalytics.bestMonth && (
                  <StatCard icon={Trophy} iconColor="text-primary" iconBg="bg-primary/10" value={`${yearAnalytics.bestMonth.label} (${yearAnalytics.bestMonth.count})`} label="Лучший месяц" />
                )}
                {yearAnalytics.worstMonth && (
                  <StatCard icon={ArrowDownRight} iconColor="text-red-400" iconBg="bg-red-500/10" value={`${yearAnalytics.worstMonth.label} (${yearAnalytics.worstMonth.count})`} label="Слабый месяц" />
                )}
              </div>

              <BarChartBlock
                data={yearAnalytics.monthEntries.map(m => ({ label: m.label, value: m.volume }))}
                title="Годовой тренд объёма"
                testId="year-volume-chart"
              />

              {(yearAnalytics.top3.length > 0 || yearAnalytics.bottom3.length > 0) && (
                <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="year-exercises">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Упражнения за год</h3>
                  {yearAnalytics.top3.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[9px] text-primary uppercase tracking-widest font-bold">Топ по росту</span>
                      {yearAnalytics.top3.map((e, i) => (
                        <div key={e.name} className="flex items-center justify-between py-1">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="text-xs font-bold text-primary/50 w-5 shrink-0">#{i + 1}</span>
                            <span className="text-xs text-white truncate">{e.name}</span>
                          </div>
                          <span className="text-xs font-bold text-primary shrink-0">+{e.delta}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {yearAnalytics.bottom3.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      <span className="text-[9px] text-red-400 uppercase tracking-widest font-bold">Регресс</span>
                      {yearAnalytics.bottom3.map((e, i) => (
                        <div key={e.name} className="flex items-center justify-between py-1">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="text-xs font-bold text-red-400/50 w-5 shrink-0">#{i + 1}</span>
                            <span className="text-xs text-white truncate">{e.name}</span>
                          </div>
                          <span className="text-xs font-bold text-red-400 shrink-0">{e.delta}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {yearAnalytics.mostStable && (
                    <div className="pt-2 border-t border-white/5">
                      <span className="text-[9px] text-muted-foreground uppercase tracking-widest font-bold">Самое стабильное</span>
                      <div className="flex items-center justify-between py-1 mt-1">
                        <span className="text-xs text-white">{yearAnalytics.mostStable.name}</span>
                        <span className="text-xs font-bold text-yellow-400">{Math.abs(yearAnalytics.mostStable.delta)}% отклонение</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="year-patterns">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Поведенческие паттерны</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center space-y-1 p-2">
                    <span className="text-xl font-display font-bold text-white block">{yearAnalytics.avgFrequency}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Трен / нед</span>
                  </div>
                  <div className="text-center space-y-1 p-2">
                    <span className="text-xl font-display font-bold text-primary block">{yearAnalytics.maxStreak}</span>
                    <span className="text-[8px] text-muted-foreground uppercase tracking-widest block">Макс серия дн</span>
                  </div>
                </div>
                {yearAnalytics.gapPeriods.length > 0 && (
                  <div className="pt-2 border-t border-white/5 space-y-1">
                    <span className="text-[9px] text-red-400 uppercase tracking-widest font-bold">Выпадения (14+ дней)</span>
                    {yearAnalytics.gapPeriods.slice(0, 3).map((g, i) => (
                      <p key={i} className="text-[10px] text-muted-foreground">{g}</p>
                    ))}
                    {yearAnalytics.gapPeriods.length > 3 && (
                      <p className="text-[10px] text-muted-foreground">...и ещё {yearAnalytics.gapPeriods.length - 3}</p>
                    )}
                  </div>
                )}
              </div>

              <InsightCard insights={yearAnalytics.insights} title="Годовой вывод" />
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
                  <span className="text-xs font-bold uppercase tracking-widest text-white leading-none">План недели</span>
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
                    placeholder="Расскажите о своих целях на эту неделю..."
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
                    value={newReps}
                    onChange={(e) => setNewReps(e.target.value)}
                    placeholder="Повторы"
                    className="input-minimal"
                  />
                  <input
                    type="number"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    placeholder="Вес (кг)"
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
                  className="w-full btn-primary py-4 mt-6 flex items-center justify-center gap-2"
                >
                  <Check className="w-5 h-5" />
                  {editingWorkoutId ? "Обновить тренировку" : "Сохранить тренировку"}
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
