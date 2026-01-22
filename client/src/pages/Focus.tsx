import { useState } from "react";
import { useTasks } from "@/hooks/use-tasks";
import { Layout } from "@/components/Layout";
import { Check, X, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";

export default function Focus() {
  const { tasks, createTask, toggleTask, deleteTask, clearCompleted } = useTasks();
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      createTask({ title: input.trim(), completed: false });
      setInput("");
    }
  };

  const activeTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);
  const hasCompleted = completedTasks.length > 0;

  return (
    <Layout title="Фокус">
      <form onSubmit={handleSubmit} className="mb-8 relative">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Новая задача..."
          className="input-minimal pr-12"
          autoFocus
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
              className="text-center text-muted-foreground py-10"
            >
              <p>Нет задач на сегодня</p>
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
            <div className="pt-4 border-t border-white/5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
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
            </div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}

function TaskItem({ 
  task, 
  onToggle, 
  onDelete 
}: { 
  task: { id: number; title: string; completed: boolean };
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <motion.div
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
}
