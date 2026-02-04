import React from "react";
import { useState } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useWeeks } from "@/hooks/use-weeks";
import { Layout } from "@/components/Layout";
import { Check, X, Plus, ArrowRight, Target as TargetIcon, User } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { getTodayISO } from "@/data/dataClient";

export default function Focus() {
  const { tasks, createTask, toggleTask, deleteTask, clearCompleted } = useTasks();
  const { activeWeek, startWeek, saveDailyLog } = useWeeks();
  const [input, setInput] = useState("");
  const [mainGoal, setMainGoal] = useState("");
  const [secGoal1, setSecGoal1] = useState("");
  const [secGoal2, setSecGoal2] = useState("");

  const todayDate = getTodayISO();
  const existingLog = JSON.parse(activeWeek?.dailyLogs || "[]").find((l: any) => l.date === todayDate);

  const [dailyGoal, setDailyGoal] = useState(existingLog?.goal || "");
  const [dailyStatus, setDailyStatus] = useState(existingLog?.status || "");
  const [dailyBlocker, setDailyBlocker] = useState(existingLog?.blocker || "");
  const [isSelectingStatus, setIsSelectingStatus] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(!existingLog?.goal);
  const stage = existingLog?.stage || 0;
  const [dailyStage, setDailyStage] = useState(stage);

  const handleSaveGoal = () => {
    if (activeWeek && activeWeek.active && dailyGoal.trim()) {
      saveDailyLog(activeWeek.id, {
        date: todayDate,
        goal: dailyGoal.trim(),
        status: dailyStatus || 'в процессе',
        blocker: dailyBlocker || 'ничего',
        stage: dailyStage
      });
      setIsEditingGoal(false);
    }
  };

  const handleSaveStatus = (status: string, blocker: string = 'ничего', stageVal?: number) => {
    const finalStage = stageVal !== undefined ? stageVal : dailyStage;
    const finalStatus = stageVal === 4 ? 'сделал' : (stageVal && stageVal > 0 ? 'частично' : status);
    saveDailyLog(activeWeek.id, {
      date: todayDate,
      goal: dailyGoal,
      status: finalStatus,
      blocker: blocker,
      stage: finalStage
    });
    setDailyStatus(finalStatus);
    setDailyBlocker(blocker);
    setDailyStage(finalStage);
    setIsSelectingStatus(false);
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
        <div className="max-w-[420px] mx-auto pt-8 px-4 text-foreground">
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
    <Layout title="Фокус" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-6">
        <header className="mb-12 relative">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-5xl font-display font-bold text-white">Фокус</h1>
            <Link href="/profile">
              <button className="w-16 h-16 rounded-[2rem] bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/30 transition-all shadow-2xl shadow-black/40 group">
                <User className="w-8 h-8 group-hover:scale-110 transition-transform" />
              </button>
            </Link>
          </div>
          
          <div className="w-full">
            <div className="mb-8">
               <div className="inline-flex bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
                  <span className="text-primary font-bold text-sm tracking-tighter uppercase">День {checkInCount + (isEditingGoal ? 1 : 0)} / 7</span>
               </div>
            </div>
            <h2 className="text-4xl font-display font-bold leading-[1.1] mb-6 text-white/90">{activeWeek.mainGoal}</h2>
          </div>
          
          {(activeWeek.secondaryGoal1 || activeWeek.secondaryGoal2) && (
            <div className="w-full space-y-3 pl-4 border-l-2 border-white/5">
              {activeWeek.secondaryGoal1 && (
                <p className="text-muted-foreground text-lg leading-snug">{activeWeek.secondaryGoal1}</p>
              )}
              {activeWeek.secondaryGoal2 && (
                <p className="text-muted-foreground text-lg leading-snug">{activeWeek.secondaryGoal2}</p>
              )}
            </div>
          )}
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
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
                placeholder="Что сегодня главное?"
                className="w-full bg-white/5 border border-white/10 p-6 rounded-2xl focus:outline-none focus:border-primary transition-colors text-2xl font-display font-bold resize-none min-h-[100px] text-white placeholder:text-muted-foreground/20"
                rows={1}
              />
              <button
                onClick={handleSaveGoal}
                disabled={!dailyGoal.trim()}
                className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:grayscale transition-all"
              >
                Закрепить цель
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <motion.div 
                layoutId="daily-goal-card"
                onClick={() => setIsSelectingStatus(true)}
                className={clsx(
                  "p-8 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group",
                  dailyStatus === 'сделал' ? "bg-primary/10 border-primary/30" : 
                  dailyStatus === 'частично' ? "bg-yellow-500/10 border-yellow-500/30" :
                  dailyStatus === 'не сделал' ? "bg-destructive/10 border-destructive/30" :
                  "bg-white/5 border-white/10 hover:border-primary/40"
                )}
              >
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                  <TargetIcon className="w-16 h-16 text-white" />
                </div>
                
                <h3 className={clsx(
                  "text-[10px] font-bold uppercase tracking-[0.2em] mb-4",
                  dailyStatus === 'сделал' ? "text-primary" : 
                  dailyStatus === 'частично' ? "text-yellow-500" :
                  dailyStatus === 'не сделал' ? "text-destructive" :
                  "text-muted-foreground"
                )}>
                  Цель дня
                </h3>
                
                <p className={clsx(
                  "text-3xl font-display font-bold leading-tight transition-all",
                  dailyStatus === 'сделал' ? "text-primary/90" : "text-white"
                )}>
                  {dailyGoal}
                </p>

                {/* Progress Stages */}
                <div className="mt-8 space-y-3">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    <span>Прогресс</span>
                    <span>{dailyStage * 25}%</span>
                  </div>
                  <div className="flex gap-1.5 h-1.5">
                    {[1, 2, 3, 4].map((s) => (
                      <div 
                        key={s}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveStatus(dailyStatus || 'в процессе', dailyBlocker, s);
                        }}
                        className={clsx(
                          "flex-1 rounded-full transition-all duration-300 cursor-pointer hover:scale-y-150",
                          s <= dailyStage ? "bg-primary shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "bg-white/10"
                        )}
                      />
                    ))}
                  </div>
                </div>

                {dailyStatus && dailyStatus !== 'в процессе' && (
                  <div className="mt-6 flex items-center gap-3">
                    <span className={clsx(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                      dailyStatus === 'сделал' ? "bg-primary/20 border-primary/30 text-primary" :
                      dailyStatus === 'частично' ? "bg-yellow-500/20 border-yellow-500/30 text-yellow-500" :
                      "bg-destructive/20 border-destructive/30 text-destructive"
                    )}>
                      {dailyStatus}
                    </span>
                    {dailyBlocker && dailyBlocker !== 'ничего' && (
                      <span className="text-muted-foreground text-[10px] uppercase tracking-widest opacity-60">• {dailyBlocker}</span>
                    )}
                  </div>
                )}
                
                {(!dailyStatus || dailyStatus === 'в процессе') && (
                  <p className="mt-6 text-xs text-muted-foreground uppercase tracking-widest opacity-40">Нажми, чтобы отметить выполнение</p>
                )}
              </motion.div>
              
              <button 
                onClick={() => setIsEditingGoal(true)}
                className="text-xs text-muted-foreground hover:text-white transition-colors underline underline-offset-4 px-2"
              >
                Изменить текст цели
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
                className="w-full max-w-[420px] glass-panel p-8 rounded-3xl border-white/10 space-y-8"
                onClick={e => e.stopPropagation()}
              >
                <div className="text-center space-y-2">
                  <h3 className="text-3xl font-display font-bold text-white leading-tight">Как успехи?</h3>
                  <p className="text-muted-foreground">Отметьте результат выполнения цели</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <button
                    onClick={() => handleSaveStatus('сделал')}
                    className="p-8 rounded-2xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-2xl transition-all shadow-lg shadow-primary/5"
                  >
                    Сделал
                  </button>
                  
                  <div className="space-y-6 pt-6 border-t border-white/5">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center px-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Стадия выполнения</span>
                        <span className="text-primary font-bold">{dailyStage * 25}%</span>
                      </div>
                      <div className="flex gap-2 h-3">
                        {[1, 2, 3, 4].map((s) => (
                          <button 
                            key={s}
                            onClick={() => setDailyStage(s)}
                            className={clsx(
                              "flex-1 rounded-lg transition-all",
                              s <= dailyStage ? "bg-primary" : "bg-white/10"
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={() => handleSaveStatus('частично', dailyBlocker, dailyStage)}
                        className="w-full p-6 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 text-yellow-500 font-bold text-xl"
                      >
                        Частично
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        {['усталость', 'прокрастинация', 'чужие задачи', 'другое'].map(blocker => (
                          <button
                            key={blocker}
                            onClick={() => handleSaveStatus('частично', blocker)}
                            className="p-4 rounded-xl border border-white/10 hover:border-yellow-500/40 hover:text-white text-xs font-bold uppercase tracking-widest text-muted-foreground transition-all"
                          >
                            {blocker}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={() => {}} 
                        className="w-full p-6 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive font-bold text-xl pointer-events-none"
                      >
                        Не сделал
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        {['усталость', 'прокрастинация', 'чужие задачи', 'другое'].map(blocker => (
                          <button
                            key={blocker}
                            onClick={() => handleSaveStatus('не сделал', blocker)}
                            className="p-4 rounded-xl border border-white/10 hover:border-destructive/40 hover:text-white text-xs font-bold uppercase tracking-widest text-muted-foreground transition-all"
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
                >
                  Закрыть
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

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
