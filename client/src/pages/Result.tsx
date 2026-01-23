import { useState } from "react";
import { useWorkouts } from "@/hooks/use-workouts";
import { useWeeks } from "@/hooks/use-weeks";
import { Layout } from "@/components/Layout";
import { motion } from "framer-motion";
import { CheckCircle2, Dumbbell, Star, AlertCircle, Check } from "lucide-react";
import { clsx } from "clsx";

export default function Result() {
  const { workouts } = useWorkouts();
  const { activeWeek, finishWeek } = useWeeks();
  
  const [isMainGoalCompleted, setIsMainGoalCompleted] = useState<boolean | null>(null);
  const [meaningful, setMeaningful] = useState<string>("");

  if (!activeWeek) {
    return (
      <Layout title="Итог">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <AlertCircle className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
          <p className="text-muted-foreground">Нет активной недели для подведения итогов</p>
        </div>
      </Layout>
    );
  }

  const logs = JSON.parse(activeWeek.dailyLogs || "[]") as any[];
  const checkInCount = logs.length;

  // Filter workouts happened during the week (simplified: all since startDate)
  const weekWorkouts = workouts.filter(w => new Date(w.date) >= new Date(activeWeek.startDate));

  const handleFinish = () => {
    if (isMainGoalCompleted !== null && meaningful) {
      finishWeek(activeWeek.id, {
        isMainGoalCompleted,
        meaningful
      });
      // Reset local state for next week
      setIsMainGoalCompleted(null);
      setMeaningful("");
    }
  };

  return (
    <Layout title="Итог">
      <div className="mb-10">
        <h1 className="text-3xl font-display font-bold">Итог недели</h1>
        <p className="text-muted-foreground text-sm mt-1">Подводим результаты и анализируем прогресс</p>
      </div>

      <div className="space-y-8 pb-24">
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <Star className="w-5 h-5 fill-current" />
            <h3 className="text-xs font-bold uppercase tracking-[0.2em]">Фокус</h3>
          </div>
          
          <div className="glass-panel p-6 rounded-2xl border-white/5 space-y-6">
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-widest mb-2">Главная цель</p>
              <h2 className="text-xl font-display font-bold">{activeWeek.mainGoal}</h2>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setIsMainGoalCompleted(true)}
                className={clsx(
                  "flex-1 py-3 rounded-xl border transition-all text-sm font-bold",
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
                  "flex-1 py-3 rounded-xl border transition-all text-sm font-bold",
                  isMainGoalCompleted === false 
                    ? "bg-destructive border-destructive text-white" 
                    : "border-white/10 text-muted-foreground hover:bg-white/5"
                )}
              >
                Не выполнена
              </button>
            </div>

            <div className="pt-4 border-t border-white/5 flex justify-between items-center">
              <span className="text-muted-foreground text-sm">Дней с отчетами</span>
              <span className="font-display font-bold text-lg">{checkInCount} / 7</span>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <Dumbbell className="w-5 h-5" />
            <h3 className="text-xs font-bold uppercase tracking-[0.2em]">Спорт</h3>
          </div>
          <div className="glass-panel p-6 rounded-2xl border-white/5 flex justify-between items-center">
            <span className="text-muted-foreground text-sm">Тренировок за неделю</span>
            <span className="font-display font-bold text-lg">{weekWorkouts.length}</span>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <CheckCircle2 className="w-5 h-5" />
            <h3 className="text-xs font-bold uppercase tracking-[0.2em]">Самооценка</h3>
          </div>
          <div className="glass-panel p-6 rounded-2xl border-white/5 space-y-6">
            <p className="text-lg font-display font-bold text-center">Эта неделя была осмысленной?</p>
            <div className="flex gap-2">
              {[
                { id: 'yes', label: 'да' },
                { id: 'neutral', label: 'нейтрально' },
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
          className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-8 disabled:opacity-50 disabled:grayscale"
        >
          <Check className="w-6 h-6" />
          Завершить неделю
        </button>
      </div>
    </Layout>
  );
}
