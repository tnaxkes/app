import React from "react";
import { useState } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useWeeks } from "@/hooks/use-weeks";
import { Layout } from "@/components/Layout";
import { Check, X, Plus, ArrowRight, Target as TargetIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";

export default function Focus() {
  const { tasks, createTask, toggleTask, deleteTask, clearCompleted } = useTasks();
  const { activeWeek, startWeek, saveDailyLog } = useWeeks();
  const [input, setInput] = useState("");
  const [mainGoal, setMainGoal] = useState("");
  const [secGoal1, setSecGoal1] = useState("");
  const [secGoal2, setSecGoal2] = useState("");

  const todayDate = new Date().toISOString().split("T")[0];
  const existingLog = JSON.parse(activeWeek?.dailyLogs || "[]").find((l: any) => l.date === todayDate);

  const [dailyGoal, setDailyGoal] = useState(existingLog?.goal || "");
  const [dailyStatus, setDailyStatus] = useState(existingLog?.status || "");
  const [dailyBlocker, setDailyBlocker] = useState(existingLog?.blocker || "");
  const [isSaved, setIsSaved] = useState(!!existingLog);

  const handleSaveDaily = () => {
    if (activeWeek && activeWeek.active && dailyGoal.trim()) {
      saveDailyLog(activeWeek.id, {
        date: todayDate,
        goal: dailyGoal.trim(),
        status: dailyStatus,
        blocker: dailyStatus === 'сделал' ? 'ничего' : dailyBlocker
      });
      setIsSaved(true);
    }
  };

  const handleStartWeek = (e: React.FormEvent) => {
    e.preventDefault();
    if (mainGoal.trim()) {
      startWeek({
        mainGoal: mainGoal.trim(),
        secondaryGoal1: secGoal1.trim() || undefined,
        secondaryGoal2: secGoal2.trim() || undefined,
      });
    }
  };

  if (!activeWeek) {
    return (
      <Layout title="Фокус">
        <div className="max-w-[420px] mx-auto pt-8 px-4">
          <h1 className="text-4xl font-display font-bold mb-8 text-center text-foreground">Соберём неделю</h1>
          <form onSubmit={handleStartWeek} className="space-y-6">
            <div>
              <label className="text-sm font-medium text-muted-foreground uppercase tracking-widest block mb-2">Главная цель</label>
              <input
                required
                value={mainGoal}
                onChange={(e) => setMainGoal(e.target.value)}
                placeholder="Что важнее всего?"
                className="input-minimal text-2xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground uppercase tracking-widest block mb-2">Вторая цель</label>
              <input
                value={secGoal1}
                onChange={(e) => setSecGoal1(e.target.value)}
                placeholder="Дополнительно"
                className="input-minimal text-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground uppercase tracking-widest block mb-2">Третья цель</label>
              <input
                value={secGoal2}
                onChange={(e) => setSecGoal2(e.target.value)}
                placeholder="Дополнительно"
                className="input-minimal text-xl"
              />
            </div>
            <button
              type="submit"
              disabled={!mainGoal.trim()}
              className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-8"
            >
              Начать неделю <ArrowRight className="w-6 h-6" />
            </button>
          </form>
        </div>
      </Layout>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeWeek.active && input.trim()) {
      createTask({ title: input.trim(), completed: false });
      setInput("");
    }
  };

  const activeTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);
  const hasCompleted = completedTasks.length > 0;

  const logs = JSON.parse(activeWeek.dailyLogs || "[]") as any[];
  const checkInCount = logs.length;

  return (
    <Layout title="Фокус">
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground">
        <header className="mb-8">
          <span className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] block mb-1">Фокус недели</span>
          <h2 className="text-2xl font-display font-bold leading-tight mb-2 text-foreground">{activeWeek.mainGoal}</h2>
          <div className="flex justify-between items-center pt-2">
            <span className="text-muted-foreground text-xs uppercase tracking-widest">День {checkInCount + (isSaved ? 0 : 1)} из 7</span>
          </div>
        </header>

        <div className="h-px bg-white/5 mb-8" />

        {isSaved ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12 p-6 glass-panel border-primary/20 rounded-2xl bg-primary/5 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <TargetIcon className="w-12 h-12 text-primary" />
            </div>
            <h3 className="text-xs font-bold text-primary uppercase tracking-[0.2em] mb-3">Цель дня</h3>
            <p className="text-2xl font-display font-bold text-white leading-tight mb-4">{dailyGoal}</p>
            <div className="flex items-center gap-2">
              <div className={clsx(
                "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                dailyStatus === 'сделал' ? "bg-primary/20 border-primary/30 text-primary" :
                dailyStatus === 'частично' ? "bg-yellow-500/20 border-yellow-500/30 text-yellow-500" :
                "bg-destructive/20 border-destructive/30 text-destructive"
              )}>
                {dailyStatus}
              </div>
              {dailyBlocker && dailyBlocker !== 'ничего' && (
                <span className="text-muted-foreground text-[10px] uppercase tracking-widest">• {dailyBlocker}</span>
              )}
            </div>
            <button 
              onClick={() => setIsSaved(false)}
              className="mt-6 text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4"
            >
              Изменить
            </button>
          </motion.div>
        ) : (
          <section className="mb-8">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">Что сегодня главное?</h3>
            <textarea
              autoFocus
              value={dailyGoal}
              onChange={(e) => {
                setDailyGoal(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = e.target.scrollHeight + 'px';
              }}
              placeholder="Главная задача дня..."
              className="w-full bg-white/5 border border-white/10 p-4 rounded-xl focus:outline-none focus:border-primary transition-colors text-lg resize-none min-h-[80px] text-foreground placeholder:text-muted-foreground/30"
              rows={1}
            />
          </section>
        )}

        {!isSaved && (
          <>
            <div className="h-px bg-white/5 mb-8" />

            <section className="mb-8">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">Статус</h3>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'сделал', label: 'сделал' },
                  { id: 'частично', label: 'частично' },
                  { id: 'не сделал', label: 'не сделал' }
                ].map((status) => (
                  <label
                    key={status.id}
                    className={clsx(
                      "flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer",
                      dailyStatus === status.id ? "bg-primary/10 border-primary text-primary" : "border-white/5 text-muted-foreground hover:bg-white/5"
                    )}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={status.id}
                      checked={dailyStatus === status.id}
                      onChange={(e) => {
                        setDailyStatus(e.target.value);
                        if (e.target.value === 'сделал') setDailyBlocker('ничего');
                      }}
                      className="hidden"
                    />
                    <div className={clsx(
                      "w-4 h-4 rounded-full border flex items-center justify-center",
                      dailyStatus === status.id ? "border-primary" : "border-white/20"
                    )}>
                      {dailyStatus === status.id && <div className="w-2 h-2 rounded-full bg-primary" />}
                    </div>
                    <span className="font-medium">{status.label}</span>
                  </label>
                ))}
              </div>
            </section>

            <AnimatePresence>
              {(dailyStatus === 'частично' || dailyStatus === 'не сделал') && (
                <motion.section 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mb-8 overflow-hidden"
                >
                  <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">Что отвлекало?</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { id: 'усталость', label: 'усталость' },
                      { id: 'прокрастинация', label: 'прокрастинация' },
                      { id: 'чужие задачи', label: 'чужие задачи' },
                      { id: 'ничего', label: 'ничего' }
                    ].map((blocker) => (
                      <label
                        key={blocker.id}
                        className={clsx(
                          "flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer",
                          dailyBlocker === blocker.id ? "bg-primary/10 border-primary text-primary" : "border-white/5 text-muted-foreground hover:bg-white/5"
                        )}
                      >
                        <input
                          type="radio"
                          name="blocker"
                          value={blocker.id}
                          checked={dailyBlocker === blocker.id}
                          onChange={(e) => setDailyBlocker(e.target.value)}
                          className="hidden"
                        />
                        <div className={clsx(
                          "w-4 h-4 rounded-full border flex items-center justify-center",
                          dailyBlocker === blocker.id ? "border-primary" : "border-white/20"
                        )}>
                          {dailyBlocker === blocker.id && <div className="w-2 h-2 rounded-full bg-primary" />}
                        </div>
                        <span className="font-medium">{blocker.label}</span>
                      </label>
                    ))}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

            <button
              onClick={handleSaveDaily}
              disabled={!dailyGoal.trim() || !dailyStatus || ((dailyStatus === 'частично' || dailyStatus === 'не сделал') && !dailyBlocker)}
              className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:grayscale"
            >
              Зафиксировать
            </button>
          </>
        )}

        <div className="h-px bg-white/5 my-12" />

        <section className="mb-8">
          <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">Задачи</h3>
          <form onSubmit={handleSubmit} className="mb-8 relative">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Добавить задачу..."
              className="input-minimal pr-12 text-foreground placeholder:text-muted-foreground/30"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-primary hover:text-primary/80 disabled:text-muted-foreground transition-colors"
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
      >
        {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
      </button>
      
      <span 
        className={clsx(
          "flex-1 text-lg leading-tight transition-all duration-300 pt-0.5",
          task.completed ? "text-muted-foreground line-through" : "text-foreground"
        )}
      >
        {task.title}
      </span>
      
      <button 
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all"
      >
        <X className="w-5 h-5" />
      </button>
    </motion.div>
  );
});
