import { useState } from "react";
import { useExercises } from "@/hooks/use-exercises";
import { Layout } from "@/components/Layout";
import { Trash2, Plus, Dumbbell } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Sport() {
  const { createExercise, deleteExercise, getTodayExercises } = useExercises();
  const [name, setName] = useState("");
  const [details, setDetails] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && details.trim()) {
      createExercise({ name: name.trim(), details: details.trim() });
      setName("");
      setDetails("");
    }
  };

  const todayExercises = getTodayExercises();

  return (
    <Layout title="Спорт">
      <form onSubmit={handleSubmit} className="mb-10 space-y-4">
        <div className="space-y-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Упражнение (напр. Жим лежа)"
            className="input-minimal"
          />
          <input
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Детали (напр. 3x10 80кг)"
            className="input-minimal"
          />
        </div>
        
        <button
          type="submit"
          disabled={!name.trim() || !details.trim()}
          className="w-full mt-4 bg-white/5 hover:bg-white/10 active:bg-white/15 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-5 h-5" />
          <span>Добавить подход</span>
        </button>
      </form>

      <div className="space-y-4">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4">
          Сегодня ({todayExercises.length})
        </h3>

        <AnimatePresence initial={false} mode="popLayout">
          {todayExercises.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center text-muted-foreground py-8 border border-dashed border-white/10 rounded-xl"
            >
              <Dumbbell className="w-10 h-10 mx-auto mb-2 opacity-20" />
              <p>Тренировка еще не началась</p>
            </motion.div>
          )}

          {todayExercises.map((exercise) => (
            <motion.div
              key={exercise.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, x: -10 }}
              className="bg-card rounded-xl p-4 flex items-center justify-between group border border-white/5 hover:border-white/10 transition-colors"
            >
              <div>
                <h4 className="font-semibold text-lg text-foreground">{exercise.name}</h4>
                <p className="text-primary mt-1 font-mono text-sm">{exercise.details}</p>
              </div>
              
              <button
                onClick={() => deleteExercise(exercise.id)}
                className="p-2 text-muted-foreground hover:text-destructive hover:bg-white/5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
