import React from "react";
import { useState, useMemo } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useDailyLogs } from "@/hooks/use-daily-logs";
import { Layout } from "@/components/Layout";
import { Check, X, Plus, Target as TargetIcon, User, Flame, Play, Brain, Activity, ChevronRight, Circle, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { getTodayISO, getCheckin, loadCheckins, getDailyGoals, saveDailyGoals, saveFocusSession, getFocusSessionsForDay, loadLongTermGoals, saveLongTermGoals } from "@/data/dataClient";

interface GoalData {
  id: string;
  text: string;
  progressPercent: number;
}

interface LongTermGoalData {
  id: string;
  text: string;
  progressPercent: number;
  createdAt: string;
}

interface DayGoals {
  goals: GoalData[];
}

const PROGRESS_DELTAS = [-25, -10, 0, 10, 25] as const;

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

  const hour = new Date().getHours();
  if (hour < 12) return "Утро — лучшее время для сложных задач. Используй его.";
  if (hour < 17) return "Сфокусируйся на 30 минут без отвлечений.";
  return "Вечер — заверши начатое и спланируй завтра.";
}

function clampProgress(val: number): number {
  return Math.max(-100, Math.min(100, val));
}

function formatProgress(val: number): string {
  if (val > 0) return `+${val}%`;
  return `${val}%`;
}

function progressColor(val: number): string {
  if (val >= 75) return "text-primary";
  if (val > 0) return "text-primary/80";
  if (val === 0) return "text-muted-foreground";
  return "text-red-400";
}

function progressBarWidth(val: number): number {
  return Math.abs(val);
}

function migrateOldGoals(stored: any): GoalData[] {
  if (!stored) return [];
  if (Array.isArray(stored.goals)) return stored.goals;
  const result: GoalData[] = [];
  if (stored.main?.text) {
    result.push({ id: "migrated_main", text: stored.main.text, progressPercent: stored.main.progressPercent ?? 0 });
  }
  if (stored.secondary?.text) {
    result.push({ id: "migrated_secondary", text: stored.secondary.text, progressPercent: stored.secondary.progressPercent ?? 0 });
  }
  return result;
}

export default function Focus() {
  const { tasks, createTask, toggleTask, deleteTask, clearCompleted } = useTasks();
  const { getLog, saveLog, getStreak } = useDailyLogs();
  const [input, setInput] = useState("");

  const todayDate = getTodayISO();
  const existingLog = getLog(todayDate);

  const storedGoals = getDailyGoals(todayDate);

  const [goals, setGoals] = useState<GoalData[]>(() => migrateOldGoals(storedGoals));

  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editingGoalText, setEditingGoalText] = useState("");
  const [isAddingGoal, setIsAddingGoal] = useState(false);

  const [longTermGoals, setLongTermGoals] = useState<LongTermGoalData[]>(() => loadLongTermGoals());
  const [isAddingLTGoal, setIsAddingLTGoal] = useState(false);
  const [editingLTGoalId, setEditingLTGoalId] = useState<string | null>(null);
  const [editingLTGoalText, setEditingLTGoalText] = useState("");
  const [ltSectionOpen, setLtSectionOpen] = useState(true);

  const [isFocusMode, setIsFocusMode] = useState(false);
  const [focusGoalId, setFocusGoalId] = useState<string | null>(null);
  const [focusStartTime, setFocusStartTime] = useState<number | null>(null);
  const [showFocusEnd, setShowFocusEnd] = useState(false);
  const [selectedDelta, setSelectedDelta] = useState<number | null>(null);

  const streak = getStreak(todayDate);
  const todayCheckin = getCheckin(todayDate);
  const recentCheckins = useMemo(() => getRecentCheckins(todayDate, 7), [todayDate]);
  const stateIndex = todayCheckin ? calcStateIndex(todayCheckin) : null;
  const recommendation = useMemo(() => generateRecommendation(todayCheckin, recentCheckins), [todayCheckin, recentCheckins]);

  const todaySessions = getFocusSessionsForDay(todayDate);

  const persistGoals = (updatedGoals: GoalData[]) => {
    const data: DayGoals = { goals: updatedGoals };
    saveDailyGoals(todayDate, data);
    setGoals(updatedGoals);

    const first = updatedGoals[0];
    if (first) {
      saveLog({
        date: todayDate,
        goal: first.text,
        status: first.progressPercent >= 100 ? "сделал" : (first.progressPercent > 0 ? "частично" : "в процессе"),
        blocker: "",
        stage: Math.floor(Math.max(0, first.progressPercent) / 25),
        progress: first.progressPercent,
      });
    }
  };

  const handleStartAdding = () => {
    setIsAddingGoal(true);
    setEditingGoalText("");
  };

  const handleSaveNewGoal = () => {
    if (!editingGoalText.trim()) return;
    const newGoal: GoalData = {
      id: `g_${Date.now()}`,
      text: editingGoalText.trim(),
      progressPercent: 0,
    };
    persistGoals([...goals, newGoal]);
    setIsAddingGoal(false);
    setEditingGoalText("");
  };

  const handleStartEditing = (goalId: string) => {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;
    setEditingGoalId(goalId);
    setEditingGoalText(goal.text);
  };

  const handleSaveEditGoal = () => {
    if (!editingGoalId || !editingGoalText.trim()) return;
    const updated = goals.map(g =>
      g.id === editingGoalId ? { ...g, text: editingGoalText.trim() } : g
    );
    persistGoals(updated);
    setEditingGoalId(null);
    setEditingGoalText("");
  };

  const handleDeleteGoal = (goalId: string) => {
    const updated = goals.filter(g => g.id !== goalId);
    persistGoals(updated);
    if (editingGoalId === goalId) {
      setEditingGoalId(null);
      setEditingGoalText("");
    }
  };

  const handleAdjustProgress = (goalId: string, delta: number) => {
    const updated = goals.map(g =>
      g.id === goalId ? { ...g, progressPercent: clampProgress(g.progressPercent + delta) } : g
    );
    persistGoals(updated);
  };

  const persistLTGoals = (updated: LongTermGoalData[]) => {
    saveLongTermGoals(updated);
    setLongTermGoals(updated);
  };

  const handleAddLTGoal = () => {
    if (!editingLTGoalText.trim()) return;
    const newGoal: LongTermGoalData = {
      id: `lt_${Date.now()}`,
      text: editingLTGoalText.trim(),
      progressPercent: 0,
      createdAt: todayDate,
    };
    persistLTGoals([...longTermGoals, newGoal]);
    setIsAddingLTGoal(false);
    setEditingLTGoalText("");
  };

  const handleEditLTGoal = () => {
    if (!editingLTGoalId || !editingLTGoalText.trim()) return;
    const updated = longTermGoals.map(g =>
      g.id === editingLTGoalId ? { ...g, text: editingLTGoalText.trim() } : g
    );
    persistLTGoals(updated);
    setEditingLTGoalId(null);
    setEditingLTGoalText("");
  };

  const handleDeleteLTGoal = (goalId: string) => {
    persistLTGoals(longTermGoals.filter(g => g.id !== goalId));
  };

  const handleAdjustLTProgress = (goalId: string, delta: number) => {
    const updated = longTermGoals.map(g =>
      g.id === goalId ? { ...g, progressPercent: clampProgress(g.progressPercent + delta) } : g
    );
    persistLTGoals(updated);
  };

  const handleStartFocus = (goalId: string | null) => {
    setFocusGoalId(goalId);
    setFocusStartTime(Date.now());
    setShowFocusEnd(false);
    setSelectedDelta(null);
    setIsFocusMode(true);
  };

  const handleEndFocus = () => {
    setShowFocusEnd(true);
  };

  const handleCompleteFocusSession = () => {
    const delta = selectedDelta ?? 0;
    const endTime = Date.now();
    const durationMin = focusStartTime ? Math.round((endTime - focusStartTime) / 60000) : 0;

    const session = {
      id: `fs_${Date.now()}`,
      date: todayDate,
      start: focusStartTime,
      end: endTime,
      durationMin,
      goalId: focusGoalId || "none",
      progressDeltaPercent: delta,
    };
    saveFocusSession(session);

    if (focusGoalId) {
      const updated = goals.map(g =>
        g.id === focusGoalId ? { ...g, progressPercent: clampProgress(g.progressPercent + delta) } : g
      );
      persistGoals(updated);
    }

    setIsFocusMode(false);
    setShowFocusEnd(false);
    setSelectedDelta(null);
    setFocusStartTime(null);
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

  const totalTaskCount = tasks.length;

  const focusLinkedGoal = focusGoalId ? goals.find(g => g.id === focusGoalId) || null : null;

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
                onClick={() => { setIsFocusMode(false); setShowFocusEnd(false); }}
                className="p-2 rounded-xl text-muted-foreground transition-colors"
                data-testid="button-exit-focus"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {focusLinkedGoal ? (
              <div className="rounded-[1.25rem] p-6 space-y-3" style={{ background: "linear-gradient(135deg, hsl(158 64% 52% / 0.15) 0%, hsl(158 64% 52% / 0.05) 100%)", border: "1px solid hsl(158 64% 52% / 0.2)" }}>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/70">Цель</p>
                <p className="text-2xl font-display font-bold leading-tight text-white" data-testid="text-focus-mode-goal">{focusLinkedGoal.text}</p>
                <p className={clsx("text-lg font-bold", progressColor(focusLinkedGoal.progressPercent))} data-testid="text-focus-goal-progress">
                  {formatProgress(focusLinkedGoal.progressPercent)}
                </p>
              </div>
            ) : (
              <div className="rounded-[1.25rem] p-6" style={{ background: "hsl(240 10% 8%)", border: "1px solid hsl(240 4% 16%)" }}>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-2">Без цели</p>
                <p className="text-lg text-white/70">Свободный фокус</p>
              </div>
            )}

            {goals.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {goals.map(g => (
                  <button
                    key={g.id}
                    onClick={() => setFocusGoalId(g.id)}
                    className={clsx(
                      "py-2 px-3 rounded-xl text-xs font-bold transition-all truncate max-w-[140px]",
                      focusGoalId === g.id
                        ? "bg-primary/20 text-primary border border-primary/30"
                        : "text-muted-foreground border border-white/10"
                    )}
                    data-testid={`button-focus-link-${g.id}`}
                  >
                    {g.text.length > 15 ? g.text.slice(0, 15) + "…" : g.text}
                  </button>
                ))}
                <button
                  onClick={() => setFocusGoalId(null)}
                  className={clsx(
                    "py-2 px-3 rounded-xl text-xs font-bold transition-all",
                    focusGoalId === null
                      ? "bg-primary/20 text-primary border border-primary/30"
                      : "text-muted-foreground border border-white/10"
                  )}
                  data-testid="button-focus-link-none"
                >
                  Без цели
                </button>
              </div>
            )}

            {!showFocusEnd ? (
              <button
                onClick={handleEndFocus}
                className="w-full py-4 rounded-[1rem] bg-primary text-primary-foreground text-base font-bold transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                data-testid="button-focus-done"
              >
                Завершить сессию
              </button>
            ) : (
              <div className="rounded-[1.25rem] p-6 space-y-5" style={{ background: "hsl(240 10% 8%)", border: "1px solid hsl(240 4% 16%)" }}>
                <p className="text-sm font-bold text-white text-center">Как продвинулся?</p>
                <div className="flex gap-2">
                  {PROGRESS_DELTAS.map(d => (
                    <button
                      key={d}
                      onClick={() => setSelectedDelta(d)}
                      className={clsx(
                        "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
                        selectedDelta === d
                          ? d > 0 ? "bg-primary/20 text-primary border border-primary/30"
                            : d < 0 ? "bg-red-500/20 text-red-400 border border-red-500/30"
                            : "bg-white/10 text-white border border-white/20"
                          : "text-muted-foreground border border-white/10"
                      )}
                      data-testid={`button-delta-${d > 0 ? "plus" : d < 0 ? "minus" : ""}${Math.abs(d)}`}
                    >
                      {d > 0 ? `+${d}%` : d === 0 ? "0%" : `${d}%`}
                    </button>
                  ))}
                </div>
                <button
                  onClick={handleCompleteFocusSession}
                  disabled={selectedDelta === null}
                  className="w-full py-4 rounded-[1rem] bg-primary text-primary-foreground text-base font-bold transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] disabled:opacity-40"
                  data-testid="button-confirm-session"
                >
                  Сохранить
                </button>
              </div>
            )}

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

        {/* 4. GOALS */}
        <section className="mb-8 space-y-4">

          <AnimatePresence initial={false} mode="popLayout">
            {goals.map((goal, idx) => (
              editingGoalId === goal.id ? (
                <motion.div key={goal.id} layout>
                  <GoalEditor
                    label={`Цель ${idx + 1}`}
                    value={editingGoalText}
                    onChange={setEditingGoalText}
                    onSave={handleSaveEditGoal}
                    onCancel={() => { setEditingGoalId(null); setEditingGoalText(""); }}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={goal.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <GoalCard
                    goal={goal}
                    index={idx}
                    onEdit={() => handleStartEditing(goal.id)}
                    onDelete={() => handleDeleteGoal(goal.id)}
                    onAdjust={(delta) => handleAdjustProgress(goal.id, delta)}
                    onStartFocus={() => handleStartFocus(goal.id)}
                  />
                </motion.div>
              )
            ))}
          </AnimatePresence>

          {isAddingGoal ? (
            <GoalEditor
              label={`Цель ${goals.length + 1}`}
              value={editingGoalText}
              onChange={setEditingGoalText}
              onSave={handleSaveNewGoal}
              onCancel={() => { setIsAddingGoal(false); setEditingGoalText(""); }}
            />
          ) : goals.length === 0 ? (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={handleStartAdding}
              className="w-full p-6 rounded-2xl border border-dashed border-white/15 bg-white/5 text-center transition-all"
              data-testid="button-add-goal"
            >
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <TargetIcon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-lg font-display font-bold text-white mb-0.5">Добавить цель дня</p>
                  <p className="text-xs text-muted-foreground">Определи фокус на сегодня</p>
                </div>
              </div>
            </motion.button>
          ) : (
            <button
              onClick={handleStartAdding}
              className="w-full flex items-center gap-3 p-4 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] text-muted-foreground transition-all"
              data-testid="button-add-goal"
            >
              <Plus className="w-4 h-4" />
              <span className="text-sm">Добавить ещё цель</span>
            </button>
          )}

          {goals.length > 0 && !isAddingGoal && !editingGoalId && (
            <button
              onClick={() => handleStartFocus(goals[0]?.id || null)}
              className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-lg font-bold flex items-center justify-center gap-2.5 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
              data-testid="button-enter-focus"
            >
              <Play className="w-5 h-5" />
              Начать фокус
            </button>
          )}

          {todaySessions.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Circle className="w-3 h-3" />
              <span data-testid="text-sessions-count">Сессий сегодня: {todaySessions.length}</span>
            </div>
          )}
        </section>

        {/* 5. LONG-TERM GOALS */}
        <section className="mb-8">
          <button
            onClick={() => setLtSectionOpen(!ltSectionOpen)}
            className="flex items-center justify-between gap-2 w-full mb-4"
            data-testid="button-toggle-lt-goals"
          >
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Долгосрочные цели</h3>
            <ChevronRight className={clsx("w-4 h-4 text-muted-foreground/50 transition-transform", ltSectionOpen && "rotate-90")} />
          </button>

          {ltSectionOpen && (
            <div className="space-y-3">
              <AnimatePresence initial={false} mode="popLayout">
                {longTermGoals.map((ltg, idx) => (
                  editingLTGoalId === ltg.id ? (
                    <motion.div key={ltg.id} layout>
                      <GoalEditor
                        label={ltg.text}
                        value={editingLTGoalText}
                        onChange={setEditingLTGoalText}
                        onSave={handleEditLTGoal}
                        onCancel={() => { setEditingLTGoalId(null); setEditingLTGoalText(""); }}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key={ltg.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                    >
                      <LongTermGoalCard
                        goal={ltg}
                        onEdit={() => { setEditingLTGoalId(ltg.id); setEditingLTGoalText(ltg.text); }}
                        onDelete={() => handleDeleteLTGoal(ltg.id)}
                        onAdjust={(delta) => handleAdjustLTProgress(ltg.id, delta)}
                      />
                    </motion.div>
                  )
                ))}
              </AnimatePresence>

              {isAddingLTGoal ? (
                <GoalEditor
                  label="Новая долгосрочная цель"
                  value={editingLTGoalText}
                  onChange={setEditingLTGoalText}
                  onSave={handleAddLTGoal}
                  onCancel={() => { setIsAddingLTGoal(false); setEditingLTGoalText(""); }}
                />
              ) : (
                <button
                  onClick={() => { setIsAddingLTGoal(true); setEditingLTGoalText(""); }}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] text-muted-foreground transition-all"
                  data-testid="button-add-lt-goal"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-sm">{longTermGoals.length === 0 ? "Добавить долгосрочную цель" : "Добавить ещё"}</span>
                </button>
              )}
            </div>
          )}
        </section>

        <div className="h-px bg-white/5 my-2" />

        {/* 6. TASKS */}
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

      </div>
    </Layout>
  );
}

function GoalEditor({ label, value, onChange, onSave, onCancel }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em]">{label}</h3>
      <textarea
        autoFocus
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          e.target.style.height = "auto";
          e.target.style.height = e.target.scrollHeight + "px";
        }}
        placeholder="Опиши цель..."
        className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl focus:outline-none focus:border-primary transition-colors text-xl font-display font-bold resize-none min-h-[80px] text-white placeholder:text-muted-foreground/20"
        rows={1}
        data-testid="input-goal-text"
      />
      <div className="flex gap-3">
        <button
          onClick={onSave}
          disabled={!value.trim()}
          className="flex-1 btn-primary py-3 text-base font-bold disabled:opacity-50 transition-all"
          data-testid="button-save-goal"
        >
          Сохранить
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-3 rounded-2xl border border-white/10 text-muted-foreground text-sm font-bold transition-all"
          data-testid="button-cancel-goal"
        >
          Отмена
        </button>
      </div>
    </div>
  );
}

function GoalCard({ goal, index, onEdit, onDelete, onAdjust, onStartFocus }: {
  goal: GoalData;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
  onAdjust: (delta: number) => void;
  onStartFocus: () => void;
}) {
  const p = goal.progressPercent;
  const isPositive = p > 0;
  const isNegative = p < 0;

  return (
    <div className="space-y-3" data-testid={`card-goal-${goal.id}`}>
      <div className="p-5 rounded-2xl border border-white/10 bg-white/5 relative overflow-hidden">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Цель {index + 1}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={onEdit}
              className="text-[10px] text-muted-foreground/60 underline underline-offset-4 transition-colors"
              data-testid={`button-edit-goal-${goal.id}`}
            >
              Изменить
            </button>
            <button
              onClick={onDelete}
              className="p-1 text-muted-foreground/40 hover:text-red-400 transition-colors"
              data-testid={`button-delete-goal-${goal.id}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p className="text-xl font-display font-bold leading-tight text-white mb-3" data-testid={`text-goal-${goal.id}`}>{goal.text}</p>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Продвижение</span>
            <span className={clsx("text-sm font-bold", progressColor(p))} data-testid={`text-progress-${goal.id}`}>
              {formatProgress(p)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 relative overflow-hidden">
            <div className="absolute inset-0 flex">
              <div className="w-1/2" />
              <div className="w-px bg-white/20 h-full" />
              <div className="w-1/2" />
            </div>
            {isPositive && (
              <div
                className="absolute top-0 left-1/2 h-full rounded-r-full bg-primary transition-all duration-300"
                style={{ width: `${progressBarWidth(p) / 2}%` }}
              />
            )}
            {isNegative && (
              <div
                className="absolute top-0 h-full rounded-l-full bg-red-400 transition-all duration-300"
                style={{ width: `${progressBarWidth(p) / 2}%`, right: "50%" }}
              />
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-1.5">
        {PROGRESS_DELTAS.map(d => (
          <button
            key={d}
            onClick={() => onAdjust(d)}
            disabled={(d < 0 && p <= -100) || (d > 0 && p >= 100)}
            className={clsx(
              "flex-1 py-2 rounded-xl text-[11px] font-bold transition-all disabled:opacity-30",
              d === 0 ? "border border-white/10 text-muted-foreground" :
              d > 0 ? "border border-primary/20 text-primary/80" :
              "border border-red-500/20 text-red-400/80"
            )}
            data-testid={`button-goal-${goal.id}-delta-${d > 0 ? "plus" : d < 0 ? "minus" : ""}${Math.abs(d)}`}
          >
            {d > 0 ? `+${d}%` : d === 0 ? "0%" : `${d}%`}
          </button>
        ))}
      </div>
    </div>
  );
}

function LongTermGoalCard({ goal, onEdit, onDelete, onAdjust }: {
  goal: LongTermGoalData;
  onEdit: () => void;
  onDelete: () => void;
  onAdjust: (delta: number) => void;
}) {
  const p = goal.progressPercent;
  const isPositive = p > 0;
  const isNegative = p < 0;

  const daysAgo = Math.floor((Date.now() - new Date(goal.createdAt).getTime()) / 86400000);
  const ageLabel = daysAgo === 0 ? "сегодня" : daysAgo === 1 ? "1 день" : daysAgo < 5 ? `${daysAgo} дня` : `${daysAgo} дней`;

  return (
    <div className="space-y-2" data-testid={`card-lt-goal-${goal.id}`}>
      <div className="p-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] relative">
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className="text-[10px] text-muted-foreground/50">{ageLabel}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={onEdit}
              className="text-[10px] text-muted-foreground/50 underline underline-offset-4 transition-colors"
              data-testid={`button-edit-lt-goal-${goal.id}`}
            >
              Изменить
            </button>
            <button
              onClick={onDelete}
              className="p-1 text-muted-foreground/30 hover:text-red-400 transition-colors"
              data-testid={`button-delete-lt-goal-${goal.id}`}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
        <p className="text-base font-display font-bold leading-tight text-white/90 mb-2" data-testid={`text-lt-goal-${goal.id}`}>{goal.text}</p>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Прогресс</span>
            <span className={clsx("text-xs font-bold", progressColor(p))} data-testid={`text-lt-progress-${goal.id}`}>
              {formatProgress(p)}
            </span>
          </div>
          <div className="h-1 rounded-full bg-white/10 relative overflow-hidden">
            <div className="absolute inset-0 flex">
              <div className="w-1/2" />
              <div className="w-px bg-white/15 h-full" />
              <div className="w-1/2" />
            </div>
            {isPositive && (
              <div
                className="absolute top-0 left-1/2 h-full rounded-r-full bg-primary/70 transition-all duration-300"
                style={{ width: `${progressBarWidth(p) / 2}%` }}
              />
            )}
            {isNegative && (
              <div
                className="absolute top-0 h-full rounded-l-full bg-red-400/70 transition-all duration-300"
                style={{ width: `${progressBarWidth(p) / 2}%`, right: "50%" }}
              />
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-1">
        {PROGRESS_DELTAS.map(d => (
          <button
            key={d}
            onClick={() => onAdjust(d)}
            disabled={(d < 0 && p <= -100) || (d > 0 && p >= 100)}
            className={clsx(
              "flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all disabled:opacity-30",
              d === 0 ? "border border-white/[0.07] text-muted-foreground/60" :
              d > 0 ? "border border-primary/15 text-primary/60" :
              "border border-red-500/15 text-red-400/60"
            )}
            data-testid={`button-lt-${goal.id}-delta-${d > 0 ? "plus" : d < 0 ? "minus" : ""}${Math.abs(d)}`}
          >
            {d > 0 ? `+${d}%` : d === 0 ? "0%" : `${d}%`}
          </button>
        ))}
      </div>
    </div>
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
