import React from "react";
import { useState, useMemo } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useDailyLogs } from "@/hooks/use-daily-logs";
import { Layout } from "@/components/Layout";
import { Check, X, Plus, Target as TargetIcon, User, Flame, Play, Square, AlertTriangle, Brain, Activity, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { getTodayISO, getCheckin, loadCheckins } from "@/data/dataClient";

function getRecentCheckins(todayISO: string, days: number) {
  const checkins = loadCheckins();
  const result: { dayISO: string; payload: any }[] = [];
  const d = new Date(todayISO);
  for (let i = 1; i <= days; i++) {
    const prev = new Date(d);
    prev.setDate(prev.getDate() - i);
    const iso = prev.toISOString().split("T")[0];
    if (checkins[iso]) {
      result.push({ dayISO: iso, payload: checkins[iso] });
    }
  }
  return result;
}

function gv(p: any, ...paths: string[]): number | null {
  for (const path of paths) {
    const parts = path.split(".");
    let v: any = p;
    for (const part of parts) {
      if (v == null) break;
      v = v[part];
    }
    if (typeof v === "number") return v;
  }
  return null;
}

function calcStateIndex(payload: any): number | null {
  if (!payload) return null;
  const energy = gv(payload, "energy.day", "energy.morning");
  const mood = gv(payload, "mental.mood");
  const focus = gv(payload, "focus.ability");
  const sleep = gv(payload, "sleep.quality");
  const stress = gv(payload, "mental.stress") ?? 5;
  const vals = [energy, mood, focus, sleep, 10 - stress].filter(
    (v) => v !== null && v !== undefined
  ) as number[];
  if (vals.length === 0) return null;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.round(avg * 10);
}

function getStateLabel(index: number): { text: string; color: string } {
  if (index >= 70) return { text: "Ресурс", color: "text-primary" };
  if (index >= 45) return { text: "Норма", color: "text-yellow-500" };
  return { text: "Перегруз", color: "text-red-400" };
}

function generateRecommendation(todayCheckin: any, recentCheckins: { dayISO: string; payload: any }[]): string {
  const today = todayCheckin;
  const recent = recentCheckins.map(c => c.payload);

  if (today) {
    const sleep = gv(today, "sleep.quality");
    const stress = gv(today, "mental.stress");
    const energy = gv(today, "energy.morning", "energy.day");

    if (sleep !== null && sleep <= 4 && stress !== null && stress >= 7)
      return "Сегодня лучше короткие и чёткие задачи. Не перегружай себя.";
    if (sleep !== null && sleep <= 4)
      return "Мало сна — сфокусируйся на 1–2 ключевых задачах.";
    if (stress !== null && stress >= 7)
      return "Уровень стресса высокий. Делай перерывы каждые 30 минут.";
    if (energy !== null && energy >= 7)
      return "Энергии много — сейчас время для самой сложной задачи.";
    if (energy !== null && energy <= 3)
      return "Энергия низкая. Начни с простого, чтобы войти в ритм.";
  }

  if (recent.length >= 2) {
    const avgStress = recent.reduce((acc, p) => {
      const s = gv(p, "mental.stress");
      return s !== null ? { sum: acc.sum + s, count: acc.count + 1 } : acc;
    }, { sum: 0, count: 0 });

    if (avgStress.count > 0 && avgStress.sum / avgStress.count >= 7)
      return "Последние дни были напряжёнными. Не расширяй список задач сегодня.";

    const avgEnergy = recent.reduce((acc, p) => {
      const e = gv(p, "energy.morning");
      return e !== null ? { sum: acc.sum + e, count: acc.count + 1 } : acc;
    }, { sum: 0, count: 0 });

    if (avgEnergy.count > 0 && avgEnergy.sum / avgEnergy.count >= 7)
      return "Обычно утром у тебя больше энергии — используй это для глубокой работы.";
  }

  const defaults = [
    "Определи одну главную задачу и начни с неё.",
    "Сфокусируйся на 30 минут без отвлечений.",
    "Разбей большую задачу на маленькие шаги.",
  ];
  const hour = new Date().getHours();
  if (hour < 12) return "Утро — лучшее время для сложных задач. Используй его.";
  if (hour < 17) return defaults[Math.floor(Math.random() * defaults.length)];
  return "Вечер — заверши начатое и спланируй завтра.";
}

const STUCK_OPTIONS = [
  { id: "tired", label: "Устал" },
  { id: "distracted", label: "Отвлёкся" },
  { id: "hard", label: "Сложно" },
  { id: "unclear", label: "Неясно что делать" },
  { id: "procrastinating", label: "Прокрастинирую" },
];

export default function Focus() {
  const { tasks, createTask, toggleTask, deleteTask, clearCompleted } = useTasks();
  const { getLog, saveLog, getStreak } = useDailyLogs();
  const [input, setInput] = useState("");

  const todayDate = getTodayISO();
  const existingLog = getLog(todayDate);

  const [dailyGoal, setDailyGoal] = useState(existingLog?.goal || "");
  const [dailyStatus, setDailyStatus] = useState(existingLog?.status || "");
  const [dailyBlocker, setDailyBlocker] = useState(existingLog?.blocker || "");
  const [isSelectingStatus, setIsSelectingStatus] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(!existingLog?.goal);
  const [dailyProgress, setDailyProgress] = useState(existingLog?.progress ?? (existingLog?.stage || 0) * 25);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isStuckOpen, setIsStuckOpen] = useState(false);
  const [stuckReason, setStuckReason] = useState(existingLog?.stuckReason || "");

  const streak = getStreak(todayDate);
  const todayCheckin = getCheckin(todayDate);
  const recentCheckins = useMemo(() => getRecentCheckins(todayDate, 7), [todayDate]);
  const stateIndex = todayCheckin ? calcStateIndex(todayCheckin) : null;
  const recommendation = useMemo(() => generateRecommendation(todayCheckin, recentCheckins), [todayCheckin, recentCheckins]);

  const persistLog = (overrides: Partial<{ goal: string; status: string; blocker: string; progress: number; stuckReason: string }>) => {
    const log = {
      date: todayDate,
      goal: overrides.goal ?? dailyGoal,
      status: overrides.status ?? (dailyStatus || "в процессе"),
      blocker: overrides.blocker ?? (dailyBlocker || "ничего"),
      stage: Math.floor((overrides.progress ?? dailyProgress) / 25),
      progress: overrides.progress ?? dailyProgress,
      stuckReason: overrides.stuckReason ?? stuckReason,
    };
    saveLog(log);
    return log;
  };

  const handleSaveGoal = () => {
    if (dailyGoal.trim()) {
      persistLog({ goal: dailyGoal.trim() });
      setIsEditingGoal(false);
    }
  };

  const handleSaveStatus = (status: string, blocker: string = "ничего", progressVal?: number) => {
    const finalProgress = progressVal !== undefined ? progressVal : dailyProgress;
    const finalStatus = finalProgress >= 100 ? "сделал" : (finalProgress > 0 ? "частично" : status);
    persistLog({ status: finalStatus, blocker, progress: finalProgress });
    setDailyStatus(finalStatus);
    setDailyBlocker(blocker);
    setDailyProgress(finalProgress);
    setIsSelectingStatus(false);
  };

  const handleAddProgress = (amount: number) => {
    const newProgress = Math.min(100, dailyProgress + amount);
    const newStatus = newProgress >= 100 ? "сделал" : (newProgress > 0 ? "частично" : dailyStatus);
    setDailyProgress(newProgress);
    setDailyStatus(newStatus);
    persistLog({ progress: newProgress, status: newStatus });
  };

  const handleSubtractProgress = (amount: number) => {
    const newProgress = Math.max(0, dailyProgress - amount);
    const newStatus = newProgress >= 100 ? "сделал" : (newProgress > 0 ? "частично" : "в процессе");
    setDailyProgress(newProgress);
    setDailyStatus(newStatus);
    persistLog({ progress: newProgress, status: newStatus });
  };

  const handleSetProgress = (val: number) => {
    const newStatus = val >= 100 ? "сделал" : (val > 0 ? "частично" : dailyStatus);
    setDailyProgress(val);
    setDailyStatus(newStatus);
    persistLog({ progress: val, status: newStatus });
  };

  const handleSelectStuck = (reason: string) => {
    setStuckReason(reason);
    persistLog({ stuckReason: reason });
    setIsStuckOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      createTask({ title: input.trim(), completed: false });
      setInput("");
    }
  };

  const activeTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);
  const hasCompleted = completedTasks.length > 0;

  const progressSegments = [25, 50, 75, 100];

  const progressRadius = 54;
  const progressCircumference = 2 * Math.PI * progressRadius;
  const progressOffset = progressCircumference - (dailyProgress / 100) * progressCircumference;

  const completedTaskCount = tasks.filter(t => t.completed).length;
  const totalTaskCount = tasks.length;

  if (isFocusMode) {
    return (
      <Layout title="Фокус" showHeader={false}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-start p-5 pt-12 overflow-y-auto"
          style={{ background: "linear-gradient(160deg, hsl(240 10% 6%) 0%, hsl(240 10% 3%) 60%, hsl(158 30% 6%) 100%)" }}
        >
          <div className="w-full max-w-[420px] space-y-5">

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse shadow-[0_0_12px_rgba(16,185,129,0.5)]" />
                <span className="text-primary font-bold text-sm uppercase tracking-widest" data-testid="text-focus-mode-label">В фокусе</span>
              </div>
              <button
                onClick={() => setIsFocusMode(false)}
                className="p-2 rounded-xl text-muted-foreground transition-colors"
                data-testid="button-exit-focus"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-[1.25rem] p-6 space-y-5" style={{ background: "linear-gradient(135deg, hsl(158 64% 52% / 0.15) 0%, hsl(158 64% 52% / 0.05) 100%)", border: "1px solid hsl(158 64% 52% / 0.2)" }}>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/70">Цель дня</p>
              <p className="text-2xl font-display font-bold leading-tight text-white" data-testid="text-focus-mode-goal">{dailyGoal}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-[1.25rem] p-5 flex flex-col items-center justify-center" style={{ background: "hsl(240 10% 8%)", border: "1px solid hsl(240 4% 16%)" }}>
                <div className="relative w-[130px] h-[130px] flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r={progressRadius} fill="none" stroke="hsl(240 4% 14%)" strokeWidth="8" />
                    <circle
                      cx="60" cy="60" r={progressRadius} fill="none"
                      stroke="hsl(158 64% 52%)"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={progressCircumference}
                      strokeDashoffset={progressOffset}
                      className="transition-all duration-700 ease-out"
                      style={{ filter: "drop-shadow(0 0 6px hsl(158 64% 52% / 0.4))" }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-display font-bold text-white">{dailyProgress}%</span>
                  </div>
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-3">Прогресс</p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="rounded-[1.25rem] p-5 flex-1 flex flex-col items-center justify-center" style={{ background: "hsl(240 10% 8%)", border: "1px solid hsl(240 4% 16%)" }}>
                  <span className="text-3xl font-display font-bold text-white">{completedTaskCount}<span className="text-muted-foreground text-lg">/{totalTaskCount}</span></span>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-2">Задачи</p>
                </div>
                <div className="rounded-[1.25rem] p-5 flex-1 flex flex-col items-center justify-center" style={{ background: "hsl(240 10% 8%)", border: "1px solid hsl(240 4% 16%)" }}>
                  <span className="text-3xl font-display font-bold text-white">{streak}</span>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-2">{streak === 1 ? "День" : streak < 5 ? "Дня" : "Дней"}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => handleSubtractProgress(10)}
                disabled={dailyProgress <= 0}
                className="flex-1 py-3.5 rounded-[1rem] text-sm font-bold text-white transition-all disabled:opacity-30"
                style={{ background: "hsl(240 10% 10%)", border: "1px solid hsl(240 4% 18%)" }}
                data-testid="button-focus-sub-10"
              >
                −10%
              </button>
              <button
                onClick={() => handleAddProgress(10)}
                disabled={dailyProgress >= 100}
                className="flex-1 py-3.5 rounded-[1rem] text-sm font-bold text-white transition-all disabled:opacity-30"
                style={{ background: "hsl(240 10% 10%)", border: "1px solid hsl(240 4% 18%)" }}
                data-testid="button-focus-add-10"
              >
                +10%
              </button>
              <button
                onClick={() => handleAddProgress(25)}
                disabled={dailyProgress >= 100}
                className="flex-1 py-3.5 rounded-[1rem] text-sm font-bold text-white transition-all disabled:opacity-30"
                style={{ background: "hsl(240 10% 10%)", border: "1px solid hsl(240 4% 18%)" }}
                data-testid="button-focus-add-25"
              >
                +25%
              </button>
            </div>

            <button
              onClick={() => { handleSaveStatus(dailyProgress >= 100 ? "сделал" : (dailyProgress > 0 ? "частично" : "в процессе"), "ничего", dailyProgress); setIsFocusMode(false); }}
              className="w-full py-4 rounded-[1rem] bg-primary text-primary-foreground text-base font-bold transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
              data-testid="button-focus-done"
            >
              Готово
            </button>

            {totalTaskCount > 0 && (
              <div className="rounded-[1.25rem] p-5 space-y-3" style={{ background: "hsl(240 10% 8%)", border: "1px solid hsl(240 4% 16%)" }}>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Задачи на сегодня</p>
                <div className="space-y-2.5">
                  {tasks.slice(0, 5).map(task => (
                    <div key={task.id} className="flex items-center gap-3">
                      <button
                        onClick={() => toggleTask(task.id)}
                        className={clsx(
                          "flex-shrink-0 w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                          task.completed ? "bg-primary border-primary" : "border-white/20"
                        )}
                        data-testid={`button-focus-toggle-${task.id}`}
                      >
                        {task.completed && <Check className="w-3 h-3 text-primary-foreground" strokeWidth={3} />}
                      </button>
                      <span className={clsx(
                        "text-sm leading-tight",
                        task.completed ? "text-muted-foreground line-through" : "text-white/80"
                      )}>{task.title}</span>
                    </div>
                  ))}
                  {tasks.length > 5 && (
                    <p className="text-xs text-muted-foreground pl-8">+{tasks.length - 5} ещё</p>
                  )}
                </div>
              </div>
            )}

          </div>
        </motion.div>
      </Layout>
    );
  }

  return (
    <Layout title="Фокус" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-6">

        {/* 1. HEADER */}
        <header className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-5xl font-display font-bold text-white" data-testid="text-page-title">Фокус</h1>
            <Link href="/profile">
              <button className="w-16 h-16 rounded-[2rem] bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/30 transition-all shadow-2xl shadow-black/40 group" data-testid="button-profile">
                <User className="w-8 h-8 group-hover:scale-110 transition-transform" />
              </button>
            </Link>
          </div>
          {streak > 0 && (
            <div className="mb-3">
              <div className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
                <Flame className="w-3.5 h-3.5 text-primary" />
                <span className="text-primary font-bold text-sm tracking-tighter uppercase" data-testid="text-streak">Серия: {streak} {streak === 1 ? "день" : streak < 5 ? "дня" : "дней"}</span>
              </div>
            </div>
          )}
        </header>

        {/* 2. RECOMMENDATION */}
        <section className="mb-6">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/5" data-testid="card-recommendation">
            <Brain className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-white/80 leading-relaxed" data-testid="text-recommendation">{recommendation}</p>
          </div>
        </section>

        {/* 3. STATE TODAY */}
        <section className="mb-8">
          {stateIndex !== null ? (
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/5" data-testid="card-state-today">
              <Activity className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-display font-bold text-white" data-testid="text-state-index">{stateIndex}</span>
                  <span className={clsx("text-sm font-bold uppercase tracking-widest", getStateLabel(stateIndex).color)} data-testid="text-state-label">
                    {getStateLabel(stateIndex).text}
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">Индекс состояния</p>
              </div>
            </div>
          ) : (
            <Link href="/checkin">
              <button className="w-full flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/5 transition-all group" data-testid="button-take-test">
                <Activity className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                <span className="text-sm text-muted-foreground group-hover:text-white transition-colors flex-1 text-left">Пройти тест дня</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
              </button>
            </Link>
          )}
        </section>

        {/* 4. FOCUS / GOAL */}
        <section className="mb-8">
          {isEditingGoal ? (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">Фокус дня</h3>
              <textarea
                autoFocus
                value={dailyGoal}
                onChange={(e) => {
                  setDailyGoal(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
                placeholder="Что сегодня главное?"
                className="w-full bg-white/5 border border-white/10 p-6 rounded-2xl focus:outline-none focus:border-primary transition-colors text-2xl font-display font-bold resize-none min-h-[100px] text-white placeholder:text-muted-foreground/20"
                rows={1}
                data-testid="input-daily-goal"
              />
              <button
                onClick={handleSaveGoal}
                disabled={!dailyGoal.trim()}
                className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:grayscale transition-all"
                data-testid="button-save-goal"
              >
                Закрепить цель
              </button>
            </div>
          ) : !dailyGoal ? (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => setIsEditingGoal(true)}
              className="w-full p-8 rounded-2xl border border-dashed border-white/15 bg-white/5 text-center transition-all"
              data-testid="button-set-goal"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <TargetIcon className="w-7 h-7 text-primary" />
                </div>
                <div>
                  <p className="text-xl font-display font-bold text-white mb-1">Задать фокус дня</p>
                  <p className="text-sm text-muted-foreground">Определи главную цель на сегодня</p>
                </div>
              </div>
            </motion.button>
          ) : dailyProgress >= 100 ? (
            <div className="space-y-4">
              <motion.div
                layoutId="daily-goal-card"
                className="p-6 rounded-2xl border border-primary/30 bg-primary/10 relative overflow-hidden"
                data-testid="card-daily-goal"
              >
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Check className="w-12 h-12 text-primary" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-3 text-primary">Цель выполнена</h3>
                <p className="text-2xl font-display font-bold leading-tight text-primary/90" data-testid="text-daily-goal">{dailyGoal}</p>
              </motion.div>

              <button
                onClick={() => setIsSelectingStatus(true)}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-lg font-bold flex items-center justify-center gap-2.5 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                data-testid="button-finish-day"
              >
                <Check className="w-5 h-5" />
                Завершить день
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSubtractProgress(10)}
                  className="px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-muted-foreground transition-all"
                  data-testid="button-sub-10"
                >
                  −10%
                </button>
                <button
                  onClick={() => setIsEditingGoal(true)}
                  className="text-xs text-muted-foreground transition-colors underline underline-offset-4 ml-auto"
                  data-testid="button-edit-goal"
                >
                  Изменить цель
                </button>
              </div>
            </div>
          ) : dailyProgress === 0 ? (
            <div className="space-y-4">
              <motion.div
                layoutId="daily-goal-card"
                className="p-6 rounded-2xl border border-white/10 bg-white/5 relative overflow-hidden"
                data-testid="card-daily-goal"
              >
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <TargetIcon className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-3 text-muted-foreground">Фокус дня</h3>
                <p className="text-2xl font-display font-bold leading-tight text-white" data-testid="text-daily-goal">{dailyGoal}</p>
              </motion.div>

              <button
                onClick={() => setIsFocusMode(true)}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-lg font-bold flex items-center justify-center gap-2.5 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                data-testid="button-enter-focus"
              >
                <Play className="w-5 h-5" />
                Начать
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleAddProgress(10)}
                  className="px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-muted-foreground transition-all"
                  data-testid="button-add-10"
                >
                  +10%
                </button>
                <button
                  onClick={() => handleAddProgress(25)}
                  className="px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-muted-foreground transition-all"
                  data-testid="button-add-25"
                >
                  +25%
                </button>
                <button
                  onClick={() => setIsEditingGoal(true)}
                  className="text-xs text-muted-foreground transition-colors underline underline-offset-4 ml-auto"
                  data-testid="button-edit-goal"
                >
                  Изменить цель
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <motion.div
                layoutId="daily-goal-card"
                className="p-6 rounded-2xl border border-white/10 bg-white/5 relative overflow-hidden"
                data-testid="card-daily-goal"
              >
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <TargetIcon className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-3 text-muted-foreground">Фокус дня</h3>
                <p className="text-2xl font-display font-bold leading-tight text-white" data-testid="text-daily-goal">{dailyGoal}</p>

                <div className="mt-5 space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    <span>Прогресс</span>
                    <span>{dailyProgress}%</span>
                  </div>
                  <div className="flex gap-1.5 h-1.5">
                    {progressSegments.map((threshold) => (
                      <div
                        key={threshold}
                        onClick={() => handleSetProgress(threshold)}
                        className={clsx(
                          "flex-1 rounded-full transition-all duration-300 cursor-pointer hover:scale-y-150",
                          dailyProgress >= threshold ? "bg-primary shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "bg-white/10"
                        )}
                        data-testid={`progress-stage-${threshold}`}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => handleSubtractProgress(10)}
                  disabled={dailyProgress <= 0}
                  className="px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-muted-foreground transition-all disabled:opacity-30"
                  data-testid="button-sub-10"
                >
                  −10%
                </button>
                <button
                  onClick={() => handleAddProgress(10)}
                  disabled={dailyProgress >= 100}
                  className="px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-muted-foreground transition-all disabled:opacity-30"
                  data-testid="button-add-10"
                >
                  +10%
                </button>
                <button
                  onClick={() => handleAddProgress(25)}
                  disabled={dailyProgress >= 100}
                  className="px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-muted-foreground transition-all disabled:opacity-30"
                  data-testid="button-add-25"
                >
                  +25%
                </button>
                <button
                  onClick={() => setIsEditingGoal(true)}
                  className="text-xs text-muted-foreground transition-colors underline underline-offset-4 ml-auto"
                  data-testid="button-edit-goal"
                >
                  Изменить
                </button>
              </div>

              <button
                onClick={() => setIsFocusMode(true)}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-lg font-bold flex items-center justify-center gap-2.5 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                data-testid="button-enter-focus"
              >
                <Play className="w-5 h-5" />
                Продолжить
              </button>
            </div>
          )}
        </section>

        {/* Status selection modal */}
        <AnimatePresence>
          {isSelectingStatus && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-6"
              onClick={() => setIsSelectingStatus(false)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-[420px] glass-panel p-8 rounded-3xl border-white/10 space-y-8 max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
              >
                <div className="text-center space-y-2">
                  <h3 className="text-3xl font-display font-bold text-white leading-tight">Как успехи?</h3>
                  <p className="text-muted-foreground">Отметьте результат выполнения цели</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <button
                    onClick={() => handleSaveStatus("сделал", "ничего", 100)}
                    className="p-8 rounded-2xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-2xl transition-all shadow-lg shadow-primary/5"
                    data-testid="button-status-done"
                  >
                    Сделал
                  </button>

                  <div className="space-y-6 pt-6 border-t border-white/5">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center px-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Прогресс</span>
                        <span className="text-primary font-bold">{dailyProgress}%</span>
                      </div>
                      <div className="flex gap-2 h-3">
                        {progressSegments.map((threshold) => (
                          <button
                            key={threshold}
                            onClick={() => { setDailyProgress(threshold); }}
                            className={clsx(
                              "flex-1 rounded-lg transition-all",
                              dailyProgress >= threshold ? "bg-primary" : "bg-white/10"
                            )}
                            data-testid={`button-stage-${threshold}`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={() => handleSaveStatus("частично", dailyBlocker, dailyProgress)}
                        className="w-full p-6 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 text-yellow-500 font-bold text-xl"
                        data-testid="button-status-partial"
                      >
                        Частично
                      </button>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={() => handleSaveStatus("не сделал", "ничего", 0)}
                        className="w-full p-6 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive font-bold text-xl transition-all"
                        data-testid="button-status-failed"
                      >
                        Не сделал
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setIsSelectingStatus(false)}
                  className="w-full py-4 text-muted-foreground hover:text-white transition-colors text-sm uppercase tracking-widest font-bold pt-4"
                  data-testid="button-close-status"
                >
                  Закрыть
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="h-px bg-white/5 my-2" />

        {/* 5. TASKS (existing tracker, preserved as-is) */}
        <section className="mb-8">
          <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Задачи</h3>
          </div>
          <form onSubmit={handleSubmit} className="mb-8 relative">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Добавить задачу..."
              className="input-minimal pr-12 text-foreground placeholder:text-muted-foreground/30"
              data-testid="input-task"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-primary hover:text-primary/80 disabled:text-muted-foreground transition-colors"
              data-testid="button-add-task"
            >
              <Plus className="w-6 h-6" />
            </button>
          </form>

          <div className="space-y-6">
            <AnimatePresence initial={false} mode="popLayout">
              {activeTasks.length === 0 && completedTasks.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  key="empty"
                  className="text-center text-muted-foreground py-10"
                >
                  <p>Список пуст</p>
                </motion.div>
              )}

              {activeTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                  onDelete={() => deleteTask(task.id)}
                />
              ))}

              {hasCompleted && (
                <motion.div key="completed-section" layout className="pt-4 border-t border-white/5">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                      Завершено ({completedTasks.length})
                    </h3>
                    <button
                      onClick={clearCompleted}
                      className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                      data-testid="button-clear-completed"
                    >
                      Очистить
                    </button>
                  </div>

                  {completedTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggle={() => toggleTask(task.id)}
                      onDelete={() => deleteTask(task.id)}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 6. "I'M STUCK" BUTTON */}
        <section className="mb-8">
          <button
            onClick={() => setIsStuckOpen(true)}
            className={clsx(
              "w-full flex items-center gap-3 p-4 rounded-2xl border transition-all text-left",
              stuckReason
                ? "border-yellow-500/20 bg-yellow-500/5"
                : "border-white/5 bg-white/[0.03]"
            )}
            data-testid="button-open-stuck"
          >
            <AlertTriangle className={clsx("w-5 h-5 shrink-0", stuckReason ? "text-yellow-500" : "text-muted-foreground")} />
            <span className={clsx("text-sm flex-1", stuckReason ? "text-yellow-500" : "text-muted-foreground")}>
              {stuckReason ? stuckReason : "Я застрял"}
            </span>
            {stuckReason && (
              <button
                onClick={(e) => { e.stopPropagation(); setStuckReason(""); persistLog({ stuckReason: "" }); }}
                className="p-1 text-muted-foreground hover:text-white transition-colors"
                data-testid="button-clear-stuck"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </button>
        </section>

        {/* Stuck modal */}
        <AnimatePresence>
          {isStuckOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-end justify-center p-6"
              onClick={() => setIsStuckOpen(false)}
            >
              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className="w-full max-w-[420px] glass-panel p-6 rounded-3xl border-white/10 space-y-4 mb-6"
                onClick={e => e.stopPropagation()}
              >
                <h3 className="text-lg font-display font-bold text-white text-center">Что мешает сейчас?</h3>
                <div className="space-y-2">
                  {STUCK_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => handleSelectStuck(opt.label)}
                      className={clsx(
                        "w-full p-4 rounded-xl border text-sm font-bold uppercase tracking-widest transition-all text-left",
                        stuckReason === opt.label
                          ? "border-yellow-500/40 bg-yellow-500/10 text-yellow-500"
                          : "border-white/10 text-muted-foreground"
                      )}
                      data-testid={`button-stuck-${opt.id}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setIsStuckOpen(false)}
                  className="w-full py-3 text-muted-foreground hover:text-white transition-colors text-sm uppercase tracking-widest font-bold"
                  data-testid="button-close-stuck"
                >
                  Закрыть
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}

const TaskItem = React.forwardRef<HTMLDivElement, {
  task: { id: number; title: string; completed: boolean };
  onToggle: () => void;
  onDelete: () => void;
}>(function TaskItem({ task, onToggle, onDelete }, ref) {
  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group flex items-start gap-4 py-2"
    >
      <button
        onClick={onToggle}
        className={clsx(
          "mt-1 flex-shrink-0 w-6 h-6 rounded-full border border-white/20 flex items-center justify-center transition-all duration-300",
          task.completed ? "bg-primary border-primary text-black" : "hover:border-primary/50"
        )}
        data-testid={`button-toggle-task-${task.id}`}
      >
        {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
      </button>

      <span
        className={clsx(
          "flex-1 text-lg leading-tight transition-all duration-300 pt-0.5",
          task.completed ? "text-muted-foreground line-through" : "text-foreground"
        )}
        data-testid={`text-task-${task.id}`}
      >
        {task.title}
      </span>

      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all"
        data-testid={`button-delete-task-${task.id}`}
      >
        <X className="w-5 h-5" />
      </button>
    </motion.div>
  );
});
