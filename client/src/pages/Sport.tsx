import { useState, useEffect } from "react";
import { useWorkouts } from "@/hooks/use-workouts";
import { Layout } from "@/components/Layout";
import { Plus, Dumbbell, X, Check, Trash2, Edit2, ChevronDown, ChevronUp, ClipboardList, Save, Maximize2, Minimize2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";

interface ExerciseSet {
  reps: string;
  weight: string;
}

interface Exercise {
  name: string;
  sets: ExerciseSet[];
}

export default function Sport() {
  const { workouts, createWorkout, deleteWorkout, updateWorkout, getExerciseHistory, getExerciseProgressByKey } = useWorkouts();
  const [activeTab, setActiveTab] = useState<"history" | "adding" | "progress">("history");
  
  // Plan state
  const [plan, setPlan] = useState("");
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);

  useEffect(() => {
    const savedPlan = localStorage.getItem("workout_plan") || "";
    setPlan(savedPlan);
  }, []);

  const savePlan = () => {
    localStorage.setItem("workout_plan", plan);
    setIsEditingPlan(false);
  };
  
  // Workout creation/editing state
  const [editingWorkoutId, setEditingWorkoutId] = useState<number | null>(null);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  
  // Current exercise being added
  const [currentExName, setCurrentExName] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [currentSets, setCurrentSets] = useState<ExerciseSet[]>([]);
  const [newReps, setNewReps] = useState("");
  const [newWeight, setNewWeight] = useState("");

  const [selectedExProgressKey, setSelectedExProgressKey] = useState<string>("");
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<number | null>(null);

  const handleAddSet = () => {
    if (newReps && newWeight) {
      setCurrentSets([...currentSets, { reps: newReps, weight: newWeight }]);
      setNewReps("");
      // Keep weight for convenience
    }
  };

  const handleAddExercise = () => {
    if (currentExName.trim() && currentSets.length > 0) {
      setExercises([...exercises, { name: currentExName.trim(), sets: currentSets }]);
      setCurrentExName("");
      setCurrentSets([]);
      setNewReps("");
      setNewWeight("");
    }
  };

  const handleSaveWorkout = () => {
    if (exercises.length > 0) {
      const exerciseData = exercises.map(ex => ({
        name: ex.name,
        details: ex.sets.map(s => `${s.reps}x${s.weight}кг`).join(", ")
      }));

      if (editingWorkoutId) {
        updateWorkout(editingWorkoutId, exerciseData, date);
      } else {
        createWorkout(exerciseData, date);
      }
      
      resetAddingState();
      setActiveTab("history");
    }
  };

  const resetAddingState = () => {
    setEditingWorkoutId(null);
    setExercises([]);
    setCurrentExName("");
    setCurrentSets([]);
    setNewReps("");
    setNewWeight("");
    setDate(new Date().toISOString().split("T")[0]);
  };

  const startEditWorkout = (e: React.MouseEvent, workout: any) => {
    e.stopPropagation();
    setEditingWorkoutId(workout.id);
    setDate(workout.date);
    
    const parsedExs = JSON.parse(workout.exercises).map((ex: any) => {
      const sets = ex.details.split(", ").map((s: string) => {
        // Handle both "@" and "x" as separators
        const separator = s.includes("@") ? "@" : "x";
        const [reps, rest] = s.split(separator);
        const weight = rest.replace("кг", "");
        return { reps, weight };
      });
      return { name: ex.name, sets };
    });
    
    setExercises(parsedExs);
    setActiveTab("adding");
  };

  const handleDeleteWorkout = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Удалить эту тренировку?")) {
      deleteWorkout(id);
      if (expandedWorkoutId === id) setExpandedWorkoutId(null);
    }
  };

  const exerciseHistory = getExerciseHistory();

  return (
    <Layout title="Спорт">
      <div className="flex justify-between items-center mb-6">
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
              onClick={() => { resetAddingState(); setActiveTab("adding"); }}
              className="btn-primary px-4 py-2 text-sm flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Добавить
            </button>
          </div>
        )}
      </div>

      {/* Workout Plan Panel */}
      <div className="mb-8">
        <motion.div 
          layout
          className={clsx(
            "relative group overflow-hidden rounded-3xl transition-all duration-500",
            isEditingPlan 
              ? "bg-white/10 border border-white/20 shadow-2xl shadow-primary/10" 
              : "bg-gradient-to-br from-white/5 to-transparent border border-white/5 hover:border-primary/20 hover:bg-white/10"
          )}
        >
          {/* Decorative background glow */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/10 blur-[60px] rounded-full pointer-events-none" />
          
          <div 
            className="relative p-5 cursor-pointer"
            onClick={() => {
              if (!isEditingPlan) {
                setIsCollapsed(!isCollapsed);
              }
            }}
          >
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20">
                  <ClipboardList className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/60 block leading-none mb-1">Тренировочный</span>
                  <span className="text-xs font-bold uppercase tracking-widest text-white leading-none">План недели</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {isEditingPlan ? (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      savePlan();
                    }} 
                    className="h-8 px-3 rounded-lg bg-primary text-black flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20 text-[10px] font-bold uppercase tracking-widest"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Сохранить
                  </button>
                ) : (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditingPlan(true);
                      setIsCollapsed(false);
                    }} 
                    className="h-8 px-3 rounded-lg bg-white/5 text-muted-foreground hover:text-white hover:bg-white/10 flex items-center gap-2 transition-all text-[10px] font-bold uppercase tracking-widest"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Изменить
                  </button>
                )}
              </div>
            </div>
            
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                {isEditingPlan ? (
                  <textarea
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                    placeholder="Расскажите о своих целях на эту неделю..."
                    className="w-full bg-black/20 rounded-2xl border border-white/10 focus:border-primary/50 focus:ring-0 text-sm text-white resize-none min-h-[120px] p-4 placeholder:text-white/10 transition-all font-light leading-relaxed"
                    autoFocus
                  />
                ) : (
                  <div 
                    className="cursor-pointer group/content" 
                    onClick={() => setIsEditingPlan(true)}
                  >
                    {plan ? (
                      <div className="relative">
                        <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap font-light pl-1">
                          {plan}
                        </p>
                        <div className="absolute -left-3 top-0 bottom-0 w-1 bg-primary/30 rounded-full opacity-0 group-hover/content:opacity-100 transition-opacity" />
                      </div>
                    ) : (
                      <div className="py-4 text-center border-2 border-dashed border-white/5 rounded-2xl hover:border-primary/20 transition-colors">
                        <p className="text-xs text-white/20 font-medium tracking-wide uppercase">Нажмите, чтобы составить план</p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </motion.div>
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
              <h2 className="text-xl font-display font-bold">
                {editingWorkoutId ? "Редактировать" : "Новая тренировка"}
              </h2>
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

              <div className="space-y-4 p-4 bg-white/5 rounded-xl border border-white/5 relative">
                <h3 className="text-sm font-bold uppercase tracking-widest">Упражнение</h3>
                <div className="relative">
                  <input
                    value={currentExName}
                    onChange={(e) => {
                      setCurrentExName(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    placeholder="Название упражнения"
                    className="input-minimal w-full"
                    data-testid="input-exercise-name"
                  />
                  
                  <AnimatePresence>
                    {showSuggestions && (() => {
                      const q = currentExName.toLowerCase().replace(/ё/g, "е").trim();
                      const filtered = exerciseHistory.filter(h =>
                        (!q || h.name.toLowerCase().replace(/ё/g, "е").includes(q)) &&
                        h.name.toLowerCase() !== currentExName.toLowerCase()
                      );
                      return filtered.length > 0 ? (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="absolute z-50 left-0 right-0 mt-2 bg-black border border-white/10 rounded-xl shadow-2xl overflow-hidden divide-y divide-white/5"
                        >
                          {filtered.slice(0, 5).map((h) => (
                            <button
                              key={h.key}
                              onClick={() => {
                                setCurrentExName(h.name);
                                setShowSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-3 text-sm hover:bg-primary/10 hover:text-primary transition-colors text-white/70"
                              data-testid={`suggestion-${h.key}`}
                            >
                              {h.name}
                            </button>
                          ))}
                        </motion.div>
                      ) : null;
                    })()}
                  </AnimatePresence>
                </div>
                
                {currentSets.length > 0 && (
                  <div className="space-y-2 py-2">
                    {currentSets.map((s, idx) => (
                      <div key={idx} className="flex justify-between text-sm bg-white/5 p-2 rounded-lg">
                        <span className="text-muted-foreground">Подход {idx + 1}</span>
                        <span className="font-bold text-primary">{s.reps} x {s.weight}кг</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    value={newReps}
                    onChange={(e) => setNewReps(e.target.value)}
                    placeholder="Повторы"
                    className="input-minimal"
                  />
                  <input
                    type="number"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    placeholder="Вес (кг)"
                    className="input-minimal"
                  />
                </div>
                
                <button
                  onClick={handleAddSet}
                  disabled={!newReps || !newWeight}
                  className="w-full py-2 border border-primary/20 text-primary rounded-xl text-xs font-bold uppercase hover:bg-primary/5 transition-colors disabled:opacity-50"
                >
                  Добавить подход
                </button>

                <button
                  onClick={() => {
                    handleAddExercise();
                    setShowSuggestions(false);
                  }}
                  disabled={!currentExName.trim() || currentSets.length === 0}
                  className="w-full py-3 bg-white/10 rounded-xl text-sm font-bold hover:bg-white/20 transition-colors disabled:opacity-50"
                >
                  Завершить упражнение
                </button>
              </div>
            </div>

            {exercises.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-white/5">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-4">Выполнено</h3>
                {exercises.map((ex, i) => (
                  <div key={i} className="bg-white/5 p-4 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">{ex.name}</span>
                      <button 
                        onClick={() => setExercises(exercises.filter((_, idx) => idx !== i))}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {ex.sets.map((s, si) => `${s.reps}x${s.weight}кг`).join(", ")}
                    </div>
                  </div>
                ))}
                
                <button
                  onClick={handleSaveWorkout}
                  className="w-full btn-primary py-4 mt-6 flex items-center justify-center gap-2"
                >
                  <Check className="w-5 h-5" />
                  {editingWorkoutId ? "Обновить тренировку" : "Сохранить тренировку"}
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
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-display font-bold">Прогресс</h2>
              <button onClick={() => setActiveTab("history")} className="text-muted-foreground hover:text-foreground" data-testid="button-close-progress">
                <X className="w-5 h-5" />
              </button>
            </div>

            {exerciseHistory.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-10" />
                <p>Добавьте тренировки, чтобы видеть прогресс</p>
              </div>
            ) : (
              <>
                <div className="flex gap-2 flex-wrap" data-testid="progress-exercise-list">
                  {exerciseHistory.map(h => (
                    <button
                      key={h.key}
                      onClick={() => setSelectedExProgressKey(h.key === selectedExProgressKey ? "" : h.key)}
                      className={clsx(
                        "px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
                        selectedExProgressKey === h.key
                          ? "bg-primary/15 text-primary border border-primary/30"
                          : "bg-white/5 text-muted-foreground border border-white/5"
                      )}
                      data-testid={`button-progress-${h.key}`}
                    >
                      {h.name}
                    </button>
                  ))}
                </div>

                {selectedExProgressKey && (() => {
                  const progressData = getExerciseProgressByKey(selectedExProgressKey);
                  if (progressData.length === 0) return (
                    <div className="text-center py-10 text-muted-foreground text-sm">Нет данных</div>
                  );

                  return (
                    <div className="space-y-3" data-testid="progress-details">
                      {progressData.map((entry, i) => {
                        const maxWeight = Math.max(...entry.sets.map(s => parseFloat(s.weight) || 0));
                        const totalVolume = entry.sets.reduce((acc, s) => acc + (parseFloat(s.reps) || 0) * (parseFloat(s.weight) || 0), 0);
                        const prevEntry = progressData[i - 1];
                        const prevMax = prevEntry ? Math.max(...prevEntry.sets.map(s => parseFloat(s.weight) || 0)) : null;
                        const weightDelta = prevMax !== null ? maxWeight - prevMax : null;

                        return (
                          <div key={`${entry.date}-${i}`} className="p-4 bg-white/[0.03] rounded-2xl border border-white/5 space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-muted-foreground font-mono">
                                {new Date(entry.date).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" })}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-white">{maxWeight} кг</span>
                                {weightDelta !== null && weightDelta !== 0 && (
                                  <span className={clsx("text-[10px] font-bold", weightDelta > 0 ? "text-primary" : "text-red-400")}>
                                    {weightDelta > 0 ? "+" : ""}{weightDelta}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-1.5 flex-wrap">
                              {entry.sets.map((s, si) => (
                                <span key={si} className="text-[10px] bg-white/5 px-2 py-1 rounded-lg text-muted-foreground">
                                  {s.reps}x{s.weight}кг
                                </span>
                              ))}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              Объём: {Math.round(totalVolume)} кг
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </>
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
                const isExpanded = expandedWorkoutId === workout.id;
                const exList = JSON.parse(workout.exercises) as any[];
                
                return (
                  <div
                    key={workout.id}
                    onClick={() => setExpandedWorkoutId(isExpanded ? null : workout.id)}
                    className={clsx(
                      "p-5 glass-panel rounded-2xl border-white/5 hover:border-white/10 transition-all cursor-pointer",
                      isExpanded && "border-primary/40 bg-primary/5 shadow-lg shadow-primary/5"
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
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => startEditWorkout(e, workout)}
                          className="p-2 text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteWorkout(e, workout.id)}
                          className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                       <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                         {exList.length} упражнений
                       </span>
                       {isExpanded ? <ChevronUp className="w-4 h-4 opacity-20" /> : <ChevronDown className="w-4 h-4 opacity-20" />}
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="pt-6 mt-4 border-t border-white/5 space-y-4">
                            {exList.map((ex, idx) => (
                              <div key={idx} className="space-y-1">
                                <p className="font-bold text-sm text-white">{ex.name}</p>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  {ex.details.split(", ").map((set: string, si: number) => (
                                    <span key={si} className="inline-block bg-white/5 px-2 py-0.5 rounded mr-1 mb-1">
                                      {set}
                                    </span>
                                  ))}
                                </p>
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
