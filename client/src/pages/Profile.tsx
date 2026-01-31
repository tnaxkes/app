import { useState } from "react";
import { useWorkouts } from "@/hooks/use-workouts";
import { useWeeks } from "@/hooks/use-weeks";
import { useUser } from "@/hooks/use-user";
import { Layout } from "@/components/Layout";
import AuthPanel from "@/components/AuthPanel";
import TestWrite from "@/components/TestWrite";
import { motion } from "framer-motion";
import { CheckCircle2, Dumbbell, Star, AlertCircle, Check, User as UserIcon } from "lucide-react";
import { clsx } from "clsx";

export default function Profile() {
  const { workouts } = useWorkouts();
  const { activeWeek, finishWeek } = useWeeks();
  const { userName } = useUser();
  
  const [isMainGoalCompleted, setIsMainGoalCompleted] = useState<boolean | null>(null);
  const [meaningful, setMeaningful] = useState<string>("");

  if (!userName) return null;

  const logs = JSON.parse(activeWeek?.dailyLogs || "[]") as any[];
  const checkInCount = logs.length;
  const weekWorkouts = activeWeek 
    ? workouts.filter(w => new Date(w.date) >= new Date(activeWeek.startDate))
    : [];

  const handleFinish = () => {
    if (activeWeek && isMainGoalCompleted !== null && meaningful) {
      finishWeek(activeWeek.id, {
        isMainGoalCompleted,
        meaningful
      });
      setIsMainGoalCompleted(null);
      setMeaningful("");
    }
  };

  return (
    <Layout title="Профиль">
      <AuthPanel />
      <TestWrite />
      <div className="mb-10 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary border border-primary/20">
          <UserIcon className="w-8 h-8" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold text-white">{userName}</h1>
          <p className="text-muted-foreground text-sm">Статистика недели</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-10">
        <div className="glass-panel p-4 rounded-2xl border border-white/5 text-center bg-white/5">
          <span className="block text-2xl font-display font-bold text-primary">{checkInCount}</span>
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Отчетов</span>
        </div>
        <div className="glass-panel p-4 rounded-2xl border border-white/5 text-center bg-white/5">
          <span className="block text-2xl font-display font-bold text-primary">{weekWorkouts.length}</span>
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Тренировок</span>
        </div>
      </div>

      <div className="space-y-8 pb-24">
        {activeWeek ? (
          <>
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <Star className="w-5 h-5 fill-current" />
                <h3 className="text-xs font-bold uppercase tracking-[0.2em]">Фокус недели</h3>
              </div>
              
              <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-6 bg-white/5">
                <div>
                  <p className="text-muted-foreground text-xs uppercase tracking-widest mb-2">Главная цель</p>
                  <h2 className="text-xl font-display font-bold text-white leading-tight">{activeWeek.mainGoal}</h2>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => setIsMainGoalCompleted(true)}
                    className={clsx(
                      "flex-1 py-3 rounded-xl border transition-all text-sm font-bold uppercase tracking-widest",
                      isMainGoalCompleted === true 
                        ? "bg-primary border-primary text-black" 
                        : "border-white/10 text-muted-foreground hover:bg-white/5"
                    )}
                  >
                    Выполнена
                  </button>
                  <button
                    onClick={() => setIsMainGoalCompleted(false)}
                    className={clsx(
                      "flex-1 py-3 rounded-xl border transition-all text-sm font-bold uppercase tracking-widest",
                      isMainGoalCompleted === false 
                        ? "bg-destructive border-destructive text-white" 
                        : "border-white/10 text-muted-foreground hover:bg-white/5"
                    )}
                  >
                    Провалена
                  </button>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="text-xs font-bold uppercase tracking-[0.2em]">Самооценка</h3>
              </div>
              <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-6 bg-white/5">
                <p className="text-lg font-display font-bold text-center text-white">Эта неделя была осмысленной?</p>
                <div className="flex gap-2">
                  {[
                    { id: 'yes', label: 'да' },
                    { id: 'neutral', label: 'средне' },
                    { id: 'no', label: 'нет' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setMeaningful(opt.id)}
                      className={clsx(
                        "flex-1 py-2.5 rounded-xl border transition-all text-xs font-bold uppercase tracking-widest",
                        meaningful === opt.id 
                          ? "bg-primary border-primary text-black" 
                          : "border-white/10 text-muted-foreground hover:bg-white/5"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <button
              onClick={handleFinish}
              disabled={isMainGoalCompleted === null || !meaningful}
              className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-8 disabled:opacity-50 disabled:grayscale transition-all"
            >
              <Check className="w-6 h-6" />
              Завершить неделю
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <AlertCircle className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
            <p className="text-muted-foreground">Нет активной недели. Начните новую во вкладке «Фокус»</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
