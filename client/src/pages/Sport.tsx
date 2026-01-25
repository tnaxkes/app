import { useState } from "react";
import { useWorkouts } from "@/hooks/use-workouts";
import { Layout } from "@/components/Layout";
import { Plus, Dumbbell, X, Check, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";

export default function Sport() {
  const { workouts, createWorkout, deleteWorkout } = useWorkouts();
  const [activeTab, setActiveTab] = useState<"history" | "adding" | "progress">("history");
  const [exercises, setExercises] = useState<{ name: string; sets: string; reps: string; weight: string }[]>([]);
  const [newName, setNewName] = useState("");
  const [newSets, setNewSets] = useState("");
  const [newReps, setNewReps] = useState("");
  const [newWeight, setNewWeight] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedEx, setSelectedEx] = useState<string>("");
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<number | null>(null);

  const handleDeleteWorkout = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Удалить эту тренировку?")) {
      deleteWorkout(id);
      if (expandedWorkoutId === id) setExpandedWorkoutId(null);
    }
  };

  const allExerciseNames = Array.from(new Set(
    workouts.flatMap(w => {
      try {
        const exList = JSON.parse(w.exercises) as any[];
        return exList.map(e => e.name);
      } catch { return []; }
    })
  )).sort();

  const getProgressData = (exName: string) => {
    if (!exName) return null;
    
    const workoutData = workouts
      .map(w => ({ ...w, exList: JSON.parse(w.exercises) as any[] }))
      .filter(w => w.exList.some(e => e.name === exName))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (workoutData.length === 0) return null;

    const lastWorkout = workoutData[0];
    const lastEx = lastWorkout.exList.find(e => e.name === exName);
    const lastWeightStr = lastEx?.details.split('@')[1] || "0";
    const lastWeight = parseFloat(lastWeightStr.replace('кг', '').trim());

    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
    
    const oldWorkouts = workoutData.filter(w => new Date(w.date) <= fourWeeksAgo);
    let oldWeight = null;
    if (oldWorkouts.length > 0) {
      const oldEx = oldWorkouts[0].exList.find(e => e.name === exName);
      const oldWeightStr = oldEx?.details.split('@')[1] || "0";
      oldWeight = parseFloat(oldWeightStr.replace('кг', '').trim());
    }

    return { lastWeight, oldWeight };
  };

  const progress = getProgressData(selectedEx);

  const handleAddExercise = () => {
    if (newName.trim()) {
      setExercises([...exercises, { 
        name: newName.trim(), 
        sets: newSets || "0", 
        reps: newReps || "0", 
        weight: newWeight || "0" 
      }]);
      setNewName("");
      setNewSets("");
      setNewReps("");
      setNewWeight("");
    }
  };

  const handleSaveWorkout = () => {
    if (exercises.length > 0) {
      const exerciseData = exercises.map(ex => ({
        name: ex.name,
        details: `${ex.sets} x ${ex.reps} @ ${ex.weight}кг`
      }));
      createWorkout(exerciseData, date);
      setExercises([]);
      setActiveTab("history");
    }
  };

  return (
    <Layout title="Спорт">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-display font-bold">Тренировки</h1>
        {activeTab === "history" && (
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("progress")}
              className="bg-white/5 hover:bg-white/10 px-4 py-2 rounded-xl text-sm font-medium transition-colors"
            >
              Прогресс
            </button>
            <button
              onClick={() => setActiveTab("adding")}
              className="btn-primary px-4 py-2 text-sm flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Добавить
            </button>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "adding" ? (
          <motion.div
            key="adding"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6 glass-panel p-6 rounded-2xl border-primary/20 mb-8"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-display font-bold">Добавить тренировку</h2>
              <button onClick={() => setActiveTab("history")} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">Дата</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-minimal"
                />
              </div>

              <div className="space-y-4 p-4 bg-white/5 rounded-xl border border-white/5">
                <h3 className="text-sm font-bold uppercase tracking-widest">Упражнение</h3>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Название упражнения"
                  className="input-minimal"
                />
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mb-1">Подходы</label>
                    <input
                      type="number"
                      value={newSets}
                      onChange={(e) => setNewSets(e.target.value)}
                      placeholder="0"
                      className="input-minimal"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mb-1">Повторы</label>
                    <input
                      type="number"
                      value={newReps}
                      onChange={(e) => setNewReps(e.target.value)}
                      placeholder="0"
                      className="input-minimal"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mb-1">Вес (кг)</label>
                    <input
                      type="number"
                      value={newWeight}
                      onChange={(e) => setNewWeight(e.target.value)}
                      placeholder="0"
                      className="input-minimal"
                    />
                  </div>
                </div>
                <button
                  onClick={handleAddExercise}
                  disabled={!newName.trim()}
                  className="w-full py-2 border border-white/10 rounded-xl text-sm hover:bg-white/5 transition-colors disabled:opacity-50"
                >
                  Добавить упражнение
                </button>
              </div>
            </div>

            {exercises.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-white/5">
                {exercises.map((ex, i) => (
                  <div key={i} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                    <span className="font-medium">{ex.name}</span>
                    <span className="text-muted-foreground text-sm">{ex.sets}х{ex.reps} • {ex.weight}кг</span>
                  </div>
                ))}
                <button
                  onClick={handleSaveWorkout}
                  className="w-full btn-primary py-3 mt-4 flex items-center justify-center gap-2"
                >
                  <Check className="w-5 h-5" />
                  Сохранить тренировку
                </button>
              </div>
            )}
          </motion.div>
        ) : activeTab === "progress" ? (
          <motion.div
            key="progress"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-display font-bold">Прогресс</h2>
              <button onClick={() => setActiveTab("history")} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              <select
                value={selectedEx}
                onChange={(e) => setSelectedEx(e.target.value)}
                className="w-full bg-white/5 border border-white/10 p-4 rounded-xl focus:outline-none focus:border-primary transition-colors text-lg"
              >
                <option value="">Выберите упражнение</option>
                {allExerciseNames.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>

              {progress ? (
                <div className="space-y-6 p-6 glass-panel rounded-2xl border-white/5">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground uppercase tracking-widest text-xs font-bold">Последний вес</span>
                    <span className="text-2xl font-display font-bold">{progress.lastWeight} кг</span>
                  </div>
                  
                  {progress.oldWeight !== null && (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground uppercase tracking-widest text-xs font-bold">4 недели назад</span>
                        <span className="text-2xl font-display font-bold">{progress.oldWeight} кг</span>
                      </div>

                      <div className="pt-6 border-t border-white/5 flex justify-between items-center">
                        <span className="text-muted-foreground uppercase tracking-widest text-xs font-bold">Разница</span>
                        <span className={clsx(
                          "text-2xl font-display font-bold",
                          progress.lastWeight - progress.oldWeight >= 0 ? "text-primary" : "text-destructive"
                        )}>
                          {progress.lastWeight - progress.oldWeight > 0 ? "+" : ""}{progress.lastWeight - progress.oldWeight} кг
                        </span>
                      </div>
                    </>
                  )}

                  {progress.oldWeight === null && (
                    <p className="text-center text-muted-foreground text-sm pt-4 italic">
                      Недостаточно данных за прошлые 4 недели
                    </p>
                  )}
                </div>
              ) : selectedEx && (
                <p className="text-center text-muted-foreground py-10">Нет данных для отображения</p>
              )}
            </div>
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
                const isExpanded = expandedWorkoutId === workout.id;
                const exList = JSON.parse(workout.exercises) as any[];
                
                return (
                  <div
                    key={workout.id}
                    onClick={() => setExpandedWorkoutId(isExpanded ? null : workout.id)}
                    className={clsx(
                      "p-5 glass-panel rounded-2xl border-white/5 hover:border-white/10 transition-all cursor-pointer",
                      isExpanded && "border-primary/40 bg-primary/5"
                    )}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-display font-bold text-lg">
                          {new Date(workout.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                        </p>
                        <p className="text-muted-foreground text-xs uppercase tracking-widest mt-0.5">
                          {new Date(workout.date).toLocaleDateString('ru-RU', { weekday: 'long' })}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-primary font-bold">{exList.length}</span>
                          <span className="text-muted-foreground text-xs ml-1 uppercase tracking-widest">Упр.</span>
                        </div>
                        <button
                          onClick={(e) => handleDeleteWorkout(e, workout.id)}
                          className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="pt-6 mt-6 border-t border-white/5 space-y-3">
                            {exList.map((ex, idx) => (
                              <div key={idx} className="flex justify-between items-center text-sm">
                                <span className="font-medium text-foreground">{ex.name}</span>
                                <span className="text-muted-foreground tabular-nums">{ex.details}</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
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
