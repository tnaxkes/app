import React from "react";
import { useState } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useDailyLogs } from "@/hooks/use-daily-logs";
import { Layout } from "@/components/Layout";
import { Check, X, Plus, Target as TargetIcon, User, Flame, Play, Square, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { getTodayISO } from "@/data/dataClient";

function getHintText(hasGoal: boolean, progress: number, status: string): string {
  if (!hasGoal) return "Определи главный фокус на сегодня";
  if (status === "сделал") return "Зафиксируй результат и заверши день";
  if (progress <= 25) return "Начни с самой сложной части цели";
  if (progress <= 75) return "Продолжай работу над целью";
  if (progress < 100) return "Закрой цель полностью";
  return "Зафиксируй результат и заверши день";
}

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
  const [isBlockerOpen, setIsBlockerOpen] = useState(false);
  const [currentBlocker, setCurrentBlocker] = useState(existingLog?.currentBlocker || "");

  const streak = getStreak(todayDate);
  const hintText = getHintText(!!dailyGoal && !isEditingGoal, dailyProgress, dailyStatus);

  const persistLog = (overrides: Partial<{ goal: string; status: string; blocker: string; progress: number; currentBlocker: string }>) => {
    const log = {
      date: todayDate,
      goal: overrides.goal ?? dailyGoal,
      status: overrides.status ?? (dailyStatus || "в процессе"),
      blocker: overrides.blocker ?? (dailyBlocker || "ничего"),
      stage: Math.floor((overrides.progress ?? dailyProgress) / 25),
      progress: overrides.progress ?? dailyProgress,
      currentBlocker: overrides.currentBlocker ?? currentBlocker,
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

  const handleSelectBlocker = (blocker: string) => {
    setCurrentBlocker(blocker);
    persistLog({ currentBlocker: blocker });
    setIsBlockerOpen(false);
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
        <header className="mb-8 relative">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-5xl font-display font-bold text-white">Фокус</h1>
            <Link href="/profile">
              <button className="w-16 h-16 rounded-[2rem] bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/30 transition-all shadow-2xl shadow-black/40 group" data-testid="button-profile">
                <User className="w-8 h-8 group-hover:scale-110 transition-transform" />
              </button>
            </Link>
          </div>

          <div className="w-full">
            {streak > 0 && (
              <div className="mb-4">
                <div className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
                  <Flame className="w-3.5 h-3.5 text-primary" />
                  <span className="text-primary font-bold text-sm tracking-tighter uppercase" data-testid="text-streak">Серия: {streak} {streak === 1 ? "день" : streak < 5 ? "дня" : "дней"}</span>
                </div>
              </div>
            )}
            <p className="text-muted-foreground text-sm" data-testid="text-hint">{hintText}</p>
          </div>
        </header>

        <section className="mb-12">
          {isEditingGoal ? (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">Цель дня</h3>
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
              className="w-full p-8 rounded-2xl border border-dashed border-white/15 bg-white/5 text-center transition-all group"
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
                className="p-8 rounded-2xl border border-primary/30 bg-primary/10 relative overflow-hidden"
                data-testid="card-daily-goal"
              >
                <div className="absolute top-0 right-0 p-6 opacity-10">
                  <Check className="w-16 h-16 text-primary" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-4 text-primary">Цель выполнена</h3>
                <p className="text-3xl font-display font-bold leading-tight text-primary/90" data-testid="text-daily-goal">{dailyGoal}</p>
                <div className="mt-6 flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border bg-primary/20 border-primary/30 text-primary" data-testid="text-daily-status">100%</span>
                </div>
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
                className="p-8 rounded-2xl border border-white/10 bg-white/5 relative overflow-hidden"
                data-testid="card-daily-goal"
              >
                <div className="absolute top-0 right-0 p-6 opacity-5">
                  <TargetIcon className="w-16 h-16 text-white" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-4 text-muted-foreground">Цель дня</h3>
                <p className="text-3xl font-display font-bold leading-tight text-white" data-testid="text-daily-goal">{dailyGoal}</p>
                <div className="mt-6 flex items-center gap-3 flex-wrap">
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10 text-muted-foreground" data-testid="text-daily-status">0%</span>
                </div>
              </motion.div>

              <button
                onClick={() => setIsFocusMode(true)}
                className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-lg font-bold flex items-center justify-center gap-2.5 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                data-testid="button-enter-focus"
              >
                <Play className="w-5 h-5" />
                Начать работу
              </button>

              <button
                onClick={() => setIsEditingGoal(true)}
                className="text-xs text-muted-foreground transition-colors underline underline-offset-4"
                data-testid="button-edit-goal"
              >
                Изменить цель
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <motion.div
                layoutId="daily-goal-card"
                onClick={() => setIsSelectingStatus(true)}
                className="p-8 rounded-2xl border border-white/10 bg-white/5 cursor-pointer relative overflow-hidden group"
                data-testid="card-daily-goal"
              >
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                  <TargetIcon className="w-16 h-16 text-white" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-4 text-muted-foreground">Цель дня</h3>
                <p className="text-3xl font-display font-bold leading-tight text-white" data-testid="text-daily-goal">{dailyGoal}</p>

                <div className="mt-8 space-y-3">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    <span>Прогресс</span>
                    <span>{dailyProgress}%</span>
                  </div>
                  <div className="flex gap-1.5 h-1.5">
                    {progressSegments.map((threshold) => (
                      <div
                        key={threshold}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetProgress(threshold);
                        }}
                        className={clsx(
                          "flex-1 rounded-full transition-all duration-300 cursor-pointer hover:scale-y-150",
                          dailyProgress >= threshold ? "bg-primary shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "bg-white/10"
                        )}
                        data-testid={`progress-stage-${threshold}`}
                      />
                    ))}
                  </div>
                </div>

                {dailyBlocker && dailyBlocker !== "ничего" && (
                  <div className="mt-4">
                    <span className="text-muted-foreground text-[10px] uppercase tracking-widest opacity-60">Мешает: {dailyBlocker}</span>
                  </div>
                )}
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
                Обновить прогресс
              </button>
            </div>
          )}
        </section>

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
                            onClick={() => {
                              setDailyProgress(threshold);
                            }}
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
                      <div className="grid grid-cols-2 gap-2">
                        {["усталость", "прокрастинация", "чужие задачи", "другое"].map(blocker => (
                          <button
                            key={blocker}
                            onClick={() => handleSaveStatus("частично", blocker, dailyProgress)}
                            className="p-4 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-all"
                            data-testid={`button-blocker-partial-${blocker}`}
                          >
                            {blocker}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={() => handleSaveStatus("не сделал", "ничего", 0)}
                        className="w-full p-6 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive font-bold text-xl transition-all"
                        data-testid="button-status-failed"
                      >
                        Не сделал
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        {["усталость", "прокрастинация", "чужие задачи", "другое"].map(blocker => (
                          <button
                            key={blocker}
                            onClick={() => handleSaveStatus("не сделал", blocker, 0)}
                            className="p-4 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-all"
                            data-testid={`button-blocker-failed-${blocker}`}
                          >
                            {blocker}
                          </button>
                        ))}
                      </div>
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

        <div className="h-px bg-white/5 my-12" />

        <section className="mb-8">
          <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Задачи</h3>
            <button
              onClick={() => setIsBlockerOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-muted-foreground hover:text-yellow-500 hover:border-yellow-500/30 transition-all"
              data-testid="button-open-blocker"
            >
              <AlertTriangle className="w-3 h-3" />
              {currentBlocker ? currentBlocker : "Что мешает?"}
            </button>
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

        <AnimatePresence>
          {isBlockerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-end justify-center p-6"
              onClick={() => setIsBlockerOpen(false)}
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
                  {["усталость", "отвлечения", "сложность задачи", "нет ясности", "прокрастинация"].map(blocker => (
                    <button
                      key={blocker}
                      onClick={() => handleSelectBlocker(blocker)}
                      className={clsx(
                        "w-full p-4 rounded-xl border text-sm font-bold uppercase tracking-widest transition-all text-left",
                        currentBlocker === blocker
                          ? "border-yellow-500/40 bg-yellow-500/10 text-yellow-500"
                          : "border-white/10 text-muted-foreground hover:border-yellow-500/30 hover:text-white"
                      )}
                      data-testid={`button-current-blocker-${blocker}`}
                    >
                      {blocker}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setIsBlockerOpen(false)}
                  className="w-full py-3 text-muted-foreground hover:text-white transition-colors text-sm uppercase tracking-widest font-bold"
                  data-testid="button-close-blocker"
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
