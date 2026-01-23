import React from "react";
import { useState } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useWeeks } from "@/hooks/use-weeks";
import { Layout } from "@/components/Layout";
import { Check, X, Plus, ArrowRight } from "lucide-react";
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

  const handleSaveDaily = () => {
    if (activeWeek && activeWeek.active && dailyGoal.trim()) {
      saveDailyLog(activeWeek.id, {
        date: todayDate,
        goal: dailyGoal.trim(),
        status: dailyStatus,
        blocker: dailyBlocker
      });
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
        <div className="max-w-md mx-auto pt-8">
          <h1 className="text-4xl font-display font-bold mb-8 text-center">Соберём неделю</h1>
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
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold">Сегодня</h1>
        <p className="text-muted-foreground uppercase tracking-widest text-xs mt-1">
          {new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      <div className="mb-10 p-6 glass-panel rounded-2xl border-primary/20 bg-primary/5">
        <div className="space-y-6">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <span className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] block mb-1">Фокус недели</span>
              <h2 className="text-2xl font-display font-bold leading-tight">{activeWeek.mainGoal}</h2>
              {(activeWeek.secondaryGoal1 || activeWeek.secondaryGoal2) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
                  {activeWeek.secondaryGoal1 && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div className="w-1 h-1 rounded-full bg-primary/40" />
                      <span>{activeWeek.secondaryGoal1}</span>
                    </div>
                  )}
                  {activeWeek.secondaryGoal2 && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div className="w-1 h-1 rounded-full bg-primary/40" />
                      <span>{activeWeek.secondaryGoal2}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] block mb-1">Прогресс</span>
              <div className="text-2xl font-display font-bold text-primary">
                {checkInCount} <span className="text-muted-foreground/40 text-lg">/ 7</span>
              </div>
            </div>
          </div>
          
          <div className="space-y-6 pt-6 border-t border-white/5">
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">Что сегодня главное?</label>
              <input
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                placeholder="Главная задача дня..."
                className="input-minimal text-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] block">Статус</label>
                <div className="flex flex-col gap-2">
                  {['сделал', 'частично', 'не сделал'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setDailyStatus(status)}
                      className={clsx(
                        "text-left px-3 py-1.5 rounded-lg text-sm transition-colors",
                        dailyStatus === status ? "bg-primary text-black" : "bg-white/5 text-muted-foreground hover:bg-white/10"
                      )}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] block">Мешало</label>
                <div className="flex flex-col gap-2">
                  {['усталость', 'прокрастинация', 'чужие задачи', 'ничего'].map((blocker) => (
                    <button
                      key={blocker}
                      onClick={() => setDailyBlocker(blocker)}
                      className={clsx(
                        "text-left px-3 py-1.5 rounded-lg text-sm transition-colors",
                        dailyBlocker === blocker ? "bg-primary text-black" : "bg-white/5 text-muted-foreground hover:bg-white/10"
                      )}
                    >
                      {blocker}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleSaveDaily}
              disabled={!dailyGoal.trim()}
              className="w-full btn-primary py-2 text-sm font-bold uppercase tracking-widest"
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
      
      <div className="mb-4">
        <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Задачи</h3>
      </div>

      <form onSubmit={handleSubmit} className="mb-8 relative">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Добавить задачу..."
          className="input-minimal pr-12"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-primary hover:text-primary/80 disabled:text-muted-foreground transition-colors"
        >
          <Plus className="w-6 h-6" />
        </button>
      </form>

      <div className="space-y-6 pb-20">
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
