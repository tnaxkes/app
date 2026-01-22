import { useState } from "react";
import { useWorkouts } from "@/hooks/use-workouts";
import { Layout } from "@/components/Layout";
import { Plus, Dumbbell, X, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";

export default function Sport() {
  const { workouts, createWorkout } = useWorkouts();
  const [isAdding, setIsAdding] = useState(false);
  const [exercises, setExercises] = useState<{ name: string; details: string }[]>([]);
  const [newName, setNewName] = useState("");
  const [newDetails, setNewDetails] = useState("");

  const handleAddExercise = () => {
    if (newName.trim() && newDetails.trim()) {
      setExercises([...exercises, { name: newName.trim(), details: newDetails.trim() }]);
      setNewName("");
      setNewDetails("");
    }
  };

  const handleSaveWorkout = () => {
    if (exercises.length > 0) {
      createWorkout(exercises);
      setExercises([]);
      setIsAdding(false);
    }
  };

  return (
    <Layout title="Спорт">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-display font-bold">Тренировки</h1>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="btn-primary px-4 py-2 text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Добавить
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isAdding ? (
          <motion.div
            key="adding"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6 glass-panel p-6 rounded-2xl border-primary/20 mb-8"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-display font-bold">Новая тренировка</h2>
              <button onClick={() => setIsAdding(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Упражнение"
                  className="input-minimal"
                />
                <input
                  value={newDetails}
                  onChange={(e) => setNewDetails(e.target.value)}
                  placeholder="Детали (3х10, 80кг)"
                  className="input-minimal"
                />
              </div>
              <button
                onClick={handleAddExercise}
                disabled={!newName.trim() || !newDetails.trim()}
                className="w-full py-2 border border-white/10 rounded-xl text-sm hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                Добавить упражнение
              </button>
            </div>

            {exercises.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-white/5">
                {exercises.map((ex, i) => (
                  <div key={i} className="flex justify-between items-center py-1">
                    <span className="font-medium">{ex.name}</span>
                    <span className="text-muted-foreground text-sm">{ex.details}</span>
                  </div>
                ))}
                <button
                  onClick={handleSaveWorkout}
                  className="w-full btn-primary py-3 mt-4 flex items-center justify-center gap-2"
                >
                  <Check className="w-5 h-5" />
                  Завершить тренировку
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {workouts.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-10" />
                <p>Пока нет тренировок</p>
              </div>
            ) : (
              workouts.map((workout) => {
                const exCount = JSON.parse(workout.exercises).length;
                return (
                  <div
                    key={workout.id}
                    className="flex justify-between items-center p-5 glass-panel rounded-2xl border-white/5 hover:border-white/10 transition-colors"
                  >
                    <div>
                      <p className="font-display font-bold text-lg">
                        {new Date(workout.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                      </p>
                      <p className="text-muted-foreground text-xs uppercase tracking-widest mt-0.5">
                        {new Date(workout.date).toLocaleDateString('ru-RU', { weekday: 'long' })}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-primary font-bold">{exCount}</span>
                      <span className="text-muted-foreground text-xs ml-1 uppercase tracking-widest">Упр.</span>
                    </div>
                  </div>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
