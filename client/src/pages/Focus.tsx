import { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/Layout";
import { User, Plus, Check, X, Minus, ChevronRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { getTodayISO, getCheckin } from "@/data/dataClient";

type GoalStatus = "none" | "doing" | "done" | "missed";

interface DailyGoal {
  text: string;
  progress: number;
  status: GoalStatus;
}

interface DailyTask {
  id: number;
  text: string;
  done: boolean;
}

function loadGoal(date: string): DailyGoal | null {
  try {
    const raw = localStorage.getItem("daily_goal");
    if (!raw) return null;
    const all = JSON.parse(raw);
    return all[date] || null;
  } catch { return null; }
}

function saveGoalToStorage(date: string, goal: DailyGoal) {
  try {
    const raw = localStorage.getItem("daily_goal");
    const all = raw ? JSON.parse(raw) : {};
    all[date] = goal;
    localStorage.setItem("daily_goal", JSON.stringify(all));
  } catch {}
}

function loadTasks(date: string): DailyTask[] {
  try {
    const raw = localStorage.getItem("daily_tasks");
    if (!raw) return [];
    const all = JSON.parse(raw);
    return all[date] || [];
  } catch { return []; }
}

function saveTasksToStorage(date: string, tasks: DailyTask[]) {
  try {
    const raw = localStorage.getItem("daily_tasks");
    const all = raw ? JSON.parse(raw) : {};
    all[date] = tasks;
    localStorage.setItem("daily_tasks", JSON.stringify(all));
  } catch {}
}

function computeIndex(checkin: any): number | null {
  if (!checkin) return null;
  const energy = checkin?.energy?.day ?? checkin?.energy?.morning ?? null;
  const focus = checkin?.focus?.ability ?? null;
  const mood = checkin?.mental?.mood ?? null;
  const sleep = checkin?.sleep?.quality ?? null;
  const stress = checkin?.mental?.stress ?? 5;
  const vals = [energy, focus, mood, sleep].filter((v) => v !== null && v !== undefined);
  if (vals.length === 0) return null;
  const sum = vals.reduce((a: number, b: number) => a + b, 0) + (10 - stress);
  return Math.round((sum / (vals.length + 1)) * 10);
}

function getIndexLabel(index: number): { text: string; color: string } {
  if (index >= 70) return { text: "Ресурс", color: "text-primary" };
  if (index >= 40) return { text: "Норма", color: "text-yellow-400" };
  return { text: "Просадка", color: "text-red-400" };
}

function getDayContext(checkin: any): string {
  if (!checkin) return "Сфокусируйся на главной цели и доведи её до результата";
  const sleepHours = checkin?.sleep?.hours ?? 7;
  const recovery = checkin?.sleep?.recovery ?? 5;
  const focus = checkin?.focus?.ability ?? 5;
  const distraction = checkin?.focus?.distraction ?? 5;
  const stress = checkin?.mental?.stress ?? 5;

  if (sleepHours < 6 || recovery < 4) return "Снизь нагрузку и выбери 1 главную задачу";
  if (stress >= 8) return "Сделай паузы и не перегружай список задач";
  if (focus < 4 || distraction >= 7) return "План: 1 блок фокуса без уведомлений";
  return "Сфокусируйся на главной цели и доведи её до результата";
}

function getTimeOfDay(): "morning" | "day" | "evening" {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "day";
  return "evening";
}

function getActionButton(timeOfDay: string, hasGoal: boolean, goalStatus: GoalStatus, hasCheckin: boolean): { label: string; action: string } {
  if (!hasGoal) return { label: "Запланировать день", action: "plan" };
  if (timeOfDay === "morning") return { label: "Запланировать день", action: "plan" };
  if (timeOfDay === "day") return { label: "Обновить прогресс", action: "update" };
  return { label: "Завершить день", action: "finish" };
}

export default function Focus() {
  const todayDate = getTodayISO();
  const [, setLocation] = useLocation();

  const checkin = getCheckin(todayDate);
  const dayIndex = computeIndex(checkin);
  const dayContext = getDayContext(checkin);
  const timeOfDay = getTimeOfDay();

  const [goal, setGoal] = useState<DailyGoal | null>(() => loadGoal(todayDate));
  const [goalInput, setGoalInput] = useState("");
  const [tasks, setTasks] = useState<DailyTask[]>(() => loadTasks(todayDate));
  const [taskInput, setTaskInput] = useState("");
  const [showMaxHint, setShowMaxHint] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [showTaskInput, setShowTaskInput] = useState(false);
  const taskInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showTaskInput && taskInputRef.current) {
      taskInputRef.current.focus();
    }
  }, [showTaskInput]);

  const saveGoal = (g: DailyGoal) => {
    setGoal(g);
    saveGoalToStorage(todayDate, g);
  };

  const saveTasks = (t: DailyTask[]) => {
    setTasks(t);
    saveTasksToStorage(todayDate, t);
  };

  const handleCreateGoal = () => {
    if (!goalInput.trim()) return;
    const newGoal: DailyGoal = { text: goalInput.trim(), progress: 0, status: "none" };
    saveGoal(newGoal);
    setGoalInput("");
  };

  const handleProgressChange = (delta: number) => {
    if (!goal) return;
    const newProgress = Math.max(0, Math.min(100, goal.progress + delta));
    const newStatus: GoalStatus = newProgress === 100 ? "done" : newProgress > 0 ? "doing" : "none";
    saveGoal({ ...goal, progress: newProgress, status: newStatus });
  };

  const handleMarkDone = () => {
    if (!goal) return;
    saveGoal({ ...goal, progress: 100, status: "done" });
  };

  const handleFinishDay = (status: GoalStatus) => {
    if (!goal) return;
    const p = status === "done" ? 100 : goal.progress;
    saveGoal({ ...goal, progress: p, status });
    setIsFinishing(false);
    if (!checkin) {
      setLocation("/checkin");
    }
  };

  const handleAddTask = () => {
    const activeTasks = tasks.filter(t => !t.done);
    if (activeTasks.length >= 3) {
      setShowMaxHint(true);
      setTimeout(() => setShowMaxHint(false), 2500);
      return;
    }
    if (!taskInput.trim()) return;
    const newTask: DailyTask = { id: Date.now(), text: taskInput.trim(), done: false };
    saveTasks([...tasks, newTask]);
    setTaskInput("");
  };

  const handleToggleTask = (id: number) => {
    saveTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));
  };

  const handleDeleteTask = (id: number) => {
    saveTasks(tasks.filter(t => t.id !== id));
  };

  const actionBtn = getActionButton(timeOfDay, !!goal, goal?.status || "none", !!checkin);

  const handleAction = () => {
    if (actionBtn.action === "plan") {
      document.getElementById("goal-section")?.scrollIntoView({ behavior: "smooth" });
    } else if (actionBtn.action === "update") {
      document.getElementById("goal-section")?.scrollIntoView({ behavior: "smooth" });
    } else {
      setIsFinishing(true);
    }
  };

  const statusConfig: Record<GoalStatus, { label: string; bg: string; text: string }> = {
    none: { label: "Не начато", bg: "bg-white/5", text: "text-muted-foreground" },
    doing: { label: "В процессе", bg: "bg-yellow-500/10", text: "text-yellow-400" },
    done: { label: "Выполнено", bg: "bg-primary/10", text: "text-primary" },
    missed: { label: "Не выполнено", bg: "bg-red-500/10", text: "text-red-400" },
  };

  const activeTasks = tasks.filter(t => !t.done);
  const doneTasks = tasks.filter(t => t.done);

  return (
    <Layout title="Фокус" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-32 text-foreground pt-6 space-y-6">

        {/* === 1. HEADER === */}
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-4xl font-display font-bold text-white" data-testid="text-header-focus">Фокус</h1>
          <Link href="/profile">
            <button className="w-11 h-11 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground transition-colors" data-testid="button-profile">
              <User className="w-5 h-5" />
            </button>
          </Link>
        </header>

        {/* === 2. DAY CONTEXT === */}
        <section className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-5 py-4" data-testid="section-day-context">
          <p className="text-sm text-muted-foreground leading-relaxed">{dayContext}</p>
        </section>

        {/* === 3. TODAY STATE === */}
        <section className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-5 py-5" data-testid="section-today-state">
          {dayIndex !== null ? (
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Индекс сегодня</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-display font-bold text-white" data-testid="text-day-index">{dayIndex}</span>
                  <span className={clsx("text-sm font-bold", getIndexLabel(dayIndex).color)} data-testid="text-day-status">{getIndexLabel(dayIndex).text}</span>
                </div>
              </div>
              <div className="w-16 h-16 rounded-full border-2 border-white/10 flex items-center justify-center relative">
                <svg className="w-16 h-16 absolute -rotate-90" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="3" className="text-white/5" />
                  <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="3"
                    className={dayIndex >= 70 ? "text-primary" : dayIndex >= 40 ? "text-yellow-400" : "text-red-400"}
                    strokeDasharray={`${(dayIndex / 100) * 175.93} 175.93`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-xs font-bold text-white">{dayIndex}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Состояние</p>
                <p className="text-sm text-muted-foreground">Тест ещё не пройден</p>
              </div>
              <Link href="/checkin">
                <button className="px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-bold flex items-center gap-1.5 transition-colors" data-testid="button-go-checkin">
                  Пройти тест дня <ChevronRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          )}
        </section>

        {/* === 4. MAIN DAILY GOAL === */}
        <section id="goal-section" className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-5 py-5 space-y-4" data-testid="section-daily-goal">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Главный фокус дня</p>

          {!goal ? (
            <div className="space-y-3">
              <textarea
                autoFocus
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="Что сегодня главное?"
                className="w-full bg-white/5 border border-white/10 p-4 rounded-xl focus:outline-none focus:border-primary/40 transition-colors text-lg font-bold resize-none min-h-[80px] text-white placeholder:text-muted-foreground/30"
                rows={2}
                data-testid="input-daily-goal"
              />
              <button
                onClick={handleCreateGoal}
                disabled={!goalInput.trim()}
                className="w-full btn-primary py-3 text-base font-bold flex items-center justify-center gap-2 disabled:opacity-40 transition-all"
                data-testid="button-save-goal"
              >
                Закрепить цель
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xl font-bold text-white leading-snug" data-testid="text-goal">{goal.text}</p>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleProgressChange(-10)}
                    className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground transition-colors"
                    data-testid="button-progress-minus"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="flex-1 min-w-[120px]">
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        className={clsx("h-full rounded-full", goal.progress === 100 ? "bg-primary" : "bg-white/40")}
                        initial={false}
                        animate={{ width: `${goal.progress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => handleProgressChange(10)}
                    className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground transition-colors"
                    data-testid="button-progress-plus"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-lg font-bold text-white tabular-nums min-w-[48px] text-right" data-testid="text-progress">{goal.progress}%</span>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className={clsx("px-3 py-1 rounded-full text-xs font-bold", statusConfig[goal.status].bg, statusConfig[goal.status].text)} data-testid="badge-goal-status">
                  {statusConfig[goal.status].label}
                </span>
                {goal.status !== "done" && (
                  <button
                    onClick={handleMarkDone}
                    className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-bold flex items-center gap-1.5 transition-colors"
                    data-testid="button-mark-done"
                  >
                    <Check className="w-4 h-4" /> Готово
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* === 5. DAILY TASKS === */}
        <section className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-5 py-5 space-y-4" data-testid="section-daily-tasks">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Задачи дня</p>

          {tasks.length === 0 && !showTaskInput ? (
            <button
              onClick={() => setShowTaskInput(true)}
              className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-muted-foreground font-bold flex items-center justify-center gap-2 transition-colors"
              data-testid="button-start-tasks"
            >
              <Plus className="w-4 h-4" /> Добавить задачу
            </button>
          ) : null}

          <AnimatePresence initial={false}>
            {activeTasks.map((task) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-3 group"
              >
                <button
                  onClick={() => handleToggleTask(task.id)}
                  className="w-6 h-6 rounded-full border border-white/20 flex-shrink-0 flex items-center justify-center transition-colors"
                  data-testid={`button-toggle-task-${task.id}`}
                />
                <span className="flex-1 text-sm text-white" data-testid={`text-task-${task.id}`}>{task.text}</span>
                <button
                  onClick={() => handleDeleteTask(task.id)}
                  className="invisible group-hover:visible p-1 text-muted-foreground transition-colors"
                  data-testid={`button-delete-task-${task.id}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
            {doneTasks.map((task) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-3 group"
              >
                <button
                  onClick={() => handleToggleTask(task.id)}
                  className="w-6 h-6 rounded-full bg-primary border-primary flex-shrink-0 flex items-center justify-center"
                  data-testid={`button-toggle-task-${task.id}`}
                >
                  <Check className="w-3.5 h-3.5 text-black" strokeWidth={3} />
                </button>
                <span className="flex-1 text-sm text-muted-foreground line-through" data-testid={`text-task-${task.id}`}>{task.text}</span>
                <button
                  onClick={() => handleDeleteTask(task.id)}
                  className="invisible group-hover:visible p-1 text-muted-foreground transition-colors"
                  data-testid={`button-delete-task-${task.id}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>

          {(tasks.length > 0 || showTaskInput) && (
            <div className="flex items-center gap-2 pt-1">
              <input
                ref={taskInputRef}
                id="task-input"
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleAddTask(); }}
                placeholder="Новая задача..."
                className="flex-1 bg-transparent border-b border-white/10 pb-1.5 text-sm text-white placeholder:text-muted-foreground/30 focus:outline-none focus:border-primary/40 transition-colors"
                data-testid="input-task"
              />
              <button
                onClick={handleAddTask}
                disabled={!taskInput.trim()}
                className="p-1.5 text-primary disabled:text-muted-foreground/30 transition-colors"
                data-testid="button-add-task"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          )}

          <AnimatePresence>
            {showMaxHint && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs text-yellow-400"
                data-testid="text-max-hint"
              >
                Максимум 3 задачи — сфокусируйся на главном
              </motion.p>
            )}
          </AnimatePresence>
        </section>

        {/* === 6. ACTION BUTTON === */}
        <div className="fixed bottom-20 left-0 right-0 px-4 z-50 pointer-events-none">
          <div className="max-w-[420px] mx-auto pointer-events-auto">
            <button
              onClick={handleAction}
              className="w-full btn-primary py-4 text-base font-bold rounded-2xl shadow-lg shadow-primary/20 transition-all"
              data-testid="button-action"
            >
              {actionBtn.label}
            </button>
          </div>
        </div>

        {/* === FINISH DAY MODAL === */}
        <AnimatePresence>
          {isFinishing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-end justify-center p-4"
              onClick={() => setIsFinishing(false)}
            >
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 40, opacity: 0 }}
                className="w-full max-w-[420px] rounded-2xl bg-card border border-white/10 p-6 space-y-4 mb-4"
                onClick={(e) => e.stopPropagation()}
              >
                <p className="text-lg font-bold text-white text-center">Как прошёл день?</p>
                <button
                  onClick={() => handleFinishDay("done")}
                  className="w-full py-4 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-base transition-colors"
                  data-testid="button-finish-done"
                >
                  Цель выполнена
                </button>
                <button
                  onClick={() => handleFinishDay("missed")}
                  className="w-full py-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 font-bold text-base transition-colors"
                  data-testid="button-finish-missed"
                >
                  Не получилось
                </button>
                <button
                  onClick={() => setIsFinishing(false)}
                  className="w-full py-3 text-muted-foreground text-sm font-bold transition-colors text-center"
                  data-testid="button-finish-cancel"
                >
                  Отмена
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
