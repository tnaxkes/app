import { useEffect, useState } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { useExercises } from "@/hooks/use-exercises";
import { useSummaries } from "@/hooks/use-summaries";
import { Layout } from "@/components/Layout";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { motion } from "framer-motion";
import { CheckCircle2, Dumbbell, Save } from "lucide-react";

export default function Result() {
  const { tasks } = useTasks();
  const { getTodayExercises } = useExercises();
  const { getTodaySummary, saveSummary } = useSummaries();
  
  const todaySummary = getTodaySummary();
  const [note, setNote] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (todaySummary) {
      setNote(todaySummary.content);
    }
  }, [todaySummary]);

  const handleSave = () => {
    saveSummary(note);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const completedTasksCount = tasks.filter(t => t.completed).length;
  const exercisesCount = getTodayExercises().length;
  const currentDate = format(new Date(), "d MMMM yyyy", { locale: ru });

  return (
    <Layout title="Итог">
      <div className="mb-8">
        <p className="text-muted-foreground capitalize">{currentDate}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-10">
        <StatsCard 
          count={completedTasksCount} 
          label="Задач выполнено" 
          icon={<CheckCircle2 className="w-6 h-6 text-primary" />} 
        />
        <StatsCard 
          count={exercisesCount} 
          label="Упражнений" 
          icon={<Dumbbell className="w-6 h-6 text-primary" />} 
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Заметки дня</h3>
          {isSaved && (
            <motion.span 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="text-primary text-xs flex items-center gap-1"
            >
              <Save className="w-3 h-3" /> Сохранено
            </motion.span>
          )}
        </div>
        
        <div className="relative">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={handleSave}
            placeholder="Как прошел день? Главные мысли..."
            className="w-full h-64 bg-card rounded-xl border border-white/5 p-4 text-base resize-none focus:outline-none focus:border-primary/50 transition-colors placeholder:text-muted-foreground/30"
          />
        </div>
        
        <p className="text-xs text-muted-foreground text-center">
          Автосохранение при выходе из поля
        </p>
      </div>
    </Layout>
  );
}

function StatsCard({ count, label, icon }: { count: number, label: string, icon: React.ReactNode }) {
  return (
    <div className="bg-card border border-white/5 p-5 rounded-2xl flex flex-col items-center justify-center text-center gap-3">
      <div className="bg-white/5 p-3 rounded-full">
        {icon}
      </div>
      <div>
        <span className="block text-3xl font-bold font-display">{count}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
