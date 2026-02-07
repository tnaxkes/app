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

function SportAnalytics({ workouts, exerciseHistory, getExerciseProgressByKey, onClose }: {
  workouts: any[];
  exerciseHistory: { name: string; key: string }[];
  getExerciseProgressByKey: (key: string) => any[];
  onClose: () => void;
}) {
  const [selectedEx, setSelectedEx] = useState<string>("");
  const [analyticsPeriod, setAnalyticsPeriod] = useState<"month" | "3months" | "all">("month");
  const todayISO = new Date().toISOString().split("T")[0];

  const filtered = useMemo(() => {
    if (analyticsPeriod === "all") return workouts;
    const days = analyticsPeriod === "month" ? 30 : 90;
    const from = isoShift(todayISO, -days);
    return workouts.filter(w => w.date >= from);
  }, [workouts, analyticsPeriod, todayISO]);

  const stats = useMemo(() => {
    let totalExercises = 0;
    let totalSets = 0;
    let totalVolume = 0;
    let totalReps = 0;

    filtered.forEach(w => {
      try {
        const exList = JSON.parse(w.exercises);
        totalExercises += exList.length;
        exList.forEach((ex: any) => {
          const sets = parseSets(ex.details);
          totalSets += sets.length;
          sets.forEach(s => {
            totalVolume += s.reps * s.weight;
            totalReps += s.reps;
          });
        });
      } catch {}
    });

    return {
      workoutCount: filtered.length,
      totalExercises,
      totalSets,
      totalVolume: Math.round(totalVolume),
      totalReps,
      avgExPerWorkout: filtered.length > 0 ? Math.round(totalExercises / filtered.length * 10) / 10 : 0,
    };
  }, [filtered]);

  const frequencyData = useMemo(() => {
    const weeks: { label: string; count: number }[] = [];
    const numWeeks = analyticsPeriod === "month" ? 4 : analyticsPeriod === "3months" ? 12 : Math.min(12, Math.ceil((filtered.length || 1)));

    const actualWeeks = Math.min(numWeeks, 12);
    for (let i = actualWeeks - 1; i >= 0; i--) {
      const weekEnd = isoShift(todayISO, -i * 7);
      const weekStart = isoShift(weekEnd, -6);
      const count = filtered.filter(w => w.date >= weekStart && w.date <= weekEnd).length;
      const label = formatDateShort(weekStart).split(" ")[0];
      weeks.push({ label, count });
    }
    return weeks;
  }, [filtered, analyticsPeriod, todayISO]);

  const personalRecords = useMemo(() => {
    const records: { name: string; key: string; maxWeight: number; maxVolume: number; date: string }[] = [];
    exerciseHistory.forEach(h => {
      const progress = getExerciseProgressByKey(h.key);
      if (progress.length === 0) return;
      let maxW = 0;
      let maxV = 0;
      let bestDate = "";
      progress.forEach(entry => {
        entry.sets.forEach((s: any) => {
          const w = parseFloat(s.weight) || 0;
          if (w > maxW) { maxW = w; bestDate = entry.date; }
          const v = (parseInt(s.reps) || 0) * w;
          if (v > maxV) maxV = v;
        });
      });
      if (maxW > 0) records.push({ name: h.name, key: h.key, maxWeight: maxW, maxVolume: Math.round(maxV), date: bestDate });
    });
    return records.sort((a, b) => b.maxWeight - a.maxWeight);
  }, [exerciseHistory, getExerciseProgressByKey]);

  const selectedProgress = useMemo(() => {
    if (!selectedEx) return [];
    return getExerciseProgressByKey(selectedEx);
  }, [selectedEx, getExerciseProgressByKey]);

  const progressChartData = useMemo(() => {
    return selectedProgress.map(entry => {
      const maxW = Math.max(...entry.sets.map((s: any) => parseFloat(s.weight) || 0));
      const vol = entry.sets.reduce((a: number, s: any) => a + (parseInt(s.reps) || 0) * (parseFloat(s.weight) || 0), 0);
      return { date: entry.date, maxWeight: maxW, volume: Math.round(vol) };
    });
  }, [selectedProgress]);

  const lastVsPrev = useMemo(() => {
    if (selectedProgress.length < 2) return null;
    const last = selectedProgress[selectedProgress.length - 1];
    const prev = selectedProgress[selectedProgress.length - 2];
    const lastMax = Math.max(...last.sets.map((s: any) => parseFloat(s.weight) || 0));
    const prevMax = Math.max(...prev.sets.map((s: any) => parseFloat(s.weight) || 0));
    const lastVol = last.sets.reduce((a: number, s: any) => a + (parseInt(s.reps) || 0) * (parseFloat(s.weight) || 0), 0);
    const prevVol = prev.sets.reduce((a: number, s: any) => a + (parseInt(s.reps) || 0) * (parseFloat(s.weight) || 0), 0);
    const lastTotalReps = last.sets.reduce((a: number, s: any) => a + (parseInt(s.reps) || 0), 0);
    const prevTotalReps = prev.sets.reduce((a: number, s: any) => a + (parseInt(s.reps) || 0), 0);

    return {
      lastDate: last.date,
      prevDate: prev.date,
      weightDelta: Math.round((lastMax - prevMax) * 10) / 10,
      volDelta: Math.round(lastVol - prevVol),
      repsDelta: lastTotalReps - prevTotalReps,
      lastMax, prevMax,
      lastVol: Math.round(lastVol), prevVol: Math.round(prevVol),
      lastReps: lastTotalReps, prevReps: prevTotalReps,
      lastSets: last.sets.length, prevSets: prev.sets.length,
    };
  }, [selectedProgress]);

  const formatVolume = (v: number) => {
    if (v >= 1000) return `${(v / 1000).toFixed(1)}т`;
    return `${v}`;
  };

  const maxFreq = Math.max(...frequencyData.map(d => d.count), 1);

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

      {/* Period Selector */}
      <div className="flex bg-white/[0.03] p-1 rounded-xl border border-white/5" data-testid="sport-analytics-period">
        {([
          { id: "month" as const, label: "Месяц" },
          { id: "3months" as const, label: "3 мес" },
          { id: "all" as const, label: "Всё время" },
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
          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-2.5" data-testid="sport-summary-cards">
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                <Dumbbell className="w-4 h-4 text-primary" />
              </div>
              <span className="text-2xl font-display font-bold text-white block" data-testid="text-workout-count">{stats.workoutCount}</span>
              <span className="text-[9px] text-muted-foreground uppercase tracking-widest block">Тренировок</span>
            </div>
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Target className="w-4 h-4 text-blue-400" />
              </div>
              <span className="text-2xl font-display font-bold text-white block" data-testid="text-exercise-count">{stats.totalExercises}</span>
              <span className="text-[9px] text-muted-foreground uppercase tracking-widest block">Упражнений</span>
            </div>
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <Flame className="w-4 h-4 text-orange-400" />
              </div>
              <span className="text-2xl font-display font-bold text-white block" data-testid="text-total-sets">{stats.totalSets}</span>
              <span className="text-[9px] text-muted-foreground uppercase tracking-widest block">Подходов</span>
            </div>
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-purple-400" />
              </div>
              <span className="text-2xl font-display font-bold text-white block" data-testid="text-total-volume">{formatVolume(stats.totalVolume)}</span>
              <span className="text-[9px] text-muted-foreground uppercase tracking-widest block">Общий объём кг</span>
            </div>
          </div>

          {/* Workout Frequency Chart */}
          {frequencyData.length > 0 && (
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="card-frequency">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Частота тренировок
              </h3>
              <div className="flex items-end justify-between gap-1 px-1" style={{ height: "100px" }}>
                {frequencyData.map((d, i) => {
                  const h = Math.max(4, (d.count / maxFreq) * 72);
                  return (
                    <div key={i} className="flex flex-col items-center gap-1 flex-1">
                      {d.count > 0 && (
                        <span className="text-[8px] font-bold text-primary">{d.count}</span>
                      )}
                      <div
                        className={clsx(
                          "w-full rounded-md transition-all",
                          d.count > 0 ? "bg-primary" : "bg-white/[0.03]"
                        )}
                        style={{ height: `${d.count > 0 ? h : 4}px`, maxWidth: "24px", margin: "0 auto" }}
                      />
                      <span className="text-[7px] font-bold text-muted-foreground">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Personal Records */}
          {personalRecords.length > 0 && (
            <div className="rounded-2xl border border-primary/15 bg-primary/[0.04] p-4 space-y-3" data-testid="card-records">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
                  <Trophy className="w-3.5 h-3.5 text-primary" />
                </div>
                <h3 className="text-xs font-display font-bold text-white uppercase tracking-wider">
                  Личные рекорды
                </h3>
              </div>
              <div className="space-y-2">
                {personalRecords.slice(0, 5).map((r, i) => (
                  <div key={r.key} className="flex items-center justify-between gap-2 py-1.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="text-xs font-bold text-primary/60 w-5 shrink-0">#{i + 1}</span>
                      <span className="text-xs text-white truncate">{r.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-display font-bold text-primary">{r.maxWeight} кг</span>
                      <span className="text-[9px] text-muted-foreground">{formatDateShort(r.date)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Exercise Progression */}
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3" data-testid="card-exercise-progress">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Прогресс по упражнениям
            </h3>

            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide" data-testid="exercise-selector">
              {exerciseHistory.map(h => (
                <button
                  key={h.key}
                  onClick={() => setSelectedEx(selectedEx === h.key ? "" : h.key)}
                  className={clsx(
                    "px-2.5 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-widest whitespace-nowrap transition-all shrink-0",
                    selectedEx === h.key
                      ? "bg-primary/15 text-primary border border-primary/30"
                      : "text-muted-foreground bg-white/[0.05] border border-white/5"
                  )}
                  data-testid={`button-ex-${h.key}`}
                >
                  {h.name}
                </button>
              ))}
            </div>

            {selectedEx && progressChartData.length > 0 && (
              <div className="space-y-4">
                {/* Weight Progression Line Chart */}
                {progressChartData.length >= 2 && (
                  <div className="space-y-2">
                    <span className="text-[9px] text-muted-foreground uppercase tracking-widest">Макс. вес</span>
                    <ProgressLineChart data={progressChartData.map(d => ({ date: d.date, value: d.maxWeight }))} unit="кг" color="hsl(158, 64%, 52%)" />
                  </div>
                )}

                {/* Volume Progression */}
                {progressChartData.length >= 2 && (
                  <div className="space-y-2">
                    <span className="text-[9px] text-muted-foreground uppercase tracking-widest">Объём за тренировку</span>
                    <ProgressLineChart data={progressChartData.map(d => ({ date: d.date, value: d.volume }))} unit="кг" color="hsl(217, 91%, 60%)" />
                  </div>
                )}

                {/* Last vs Previous Comparison */}
                {lastVsPrev && (
                  <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 space-y-3" data-testid="card-comparison">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Сравнение с прошлой
                    </h4>
                    <div className="grid grid-cols-3 gap-3">
                      <ComparisonMetric
                        label="Вес"
                        current={`${lastVsPrev.lastMax}`}
                        delta={lastVsPrev.weightDelta}
                        unit="кг"
                      />
                      <ComparisonMetric
                        label="Объём"
                        current={formatVolume(lastVsPrev.lastVol)}
                        delta={lastVsPrev.volDelta}
                        unit="кг"
                      />
                      <ComparisonMetric
                        label="Повторы"
                        current={`${lastVsPrev.lastReps}`}
                        delta={lastVsPrev.repsDelta}
                        unit=""
                      />
                    </div>
                    <div className="flex justify-between text-[9px] text-muted-foreground pt-1 border-t border-white/5">
                      <span>{formatDateShort(lastVsPrev.prevDate)}</span>
                      <span className="text-primary font-bold">{formatDateShort(lastVsPrev.lastDate)}</span>
                    </div>
                  </div>
                )}

                {/* All Entries */}
                <div className="space-y-1.5">
                  <span className="text-[9px] text-muted-foreground uppercase tracking-widest">История</span>
                  {[...progressChartData].reverse().map((entry, i) => {
                    const prevEntry = progressChartData[progressChartData.length - 2 - i];
                    const wDelta = prevEntry ? entry.maxWeight - prevEntry.maxWeight : null;
                    return (
                      <div key={`${entry.date}-${i}`} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                        <span className="text-[10px] text-muted-foreground font-mono w-16">{formatDateShort(entry.date)}</span>
                        <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden mx-3">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${Math.min(100, (entry.maxWeight / Math.max(...progressChartData.map(d => d.maxWeight))) * 100)}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-bold text-white">{entry.maxWeight}кг</span>
                          {wDelta !== null && wDelta !== 0 && (
                            <span className={clsx("text-[9px] font-bold", wDelta > 0 ? "text-primary" : "text-red-400")}>
                              {wDelta > 0 ? "+" : ""}{wDelta}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedEx && progressChartData.length === 0 && (
              <div className="text-center py-6 text-muted-foreground text-sm">Нет данных</div>
            )}

            {!selectedEx && exerciseHistory.length > 0 && (
              <div className="text-center py-6 text-muted-foreground text-xs">
                Выберите упражнение для просмотра прогресса
              </div>
            )}
          </div>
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
