import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { ArrowLeft, Check, Target, Lock } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { getTodayISO, getDailyGoals, saveDailyGoals } from "@/data/dataClient";
import { useAuth } from "@/contexts/AuthContext";
import type { GoalData } from "@/types/goals";

const PROGRESS_DELTAS = [-25, -10, 0, 10, 25] as const;

function formatProgress(val: number): string {
  if (val > 0) return `+${val}%`;
  return `${val}%`;
}

function progressColor(val: number): string {
  if (val >= 75) return "text-primary";
  if (val > 0) return "text-primary/80";
  if (val === 0) return "text-muted-foreground";
  return "text-red-400";
}

export default function GoalDetail() {
  const [, params] = useRoute("/goal/:id");
  const [, navigate] = useLocation();
  const { requireAuth, isAuthed } = useAuth();
  const goalId = params?.id;

  const todayDate = getTodayISO();

  const [goal, setGoal] = useState<GoalData | null>(null);
  const [notes, setNotes] = useState("");
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);

  useEffect(() => {
    if (!goalId) return;
    const stored = getDailyGoals(todayDate);
    const goals: GoalData[] = stored?.goals || [];
    const found = goals.find((g: GoalData) => g.id === goalId);
    if (found) {
      setGoal(found);
      setNotes(found.notes || "");
    }
  }, [goalId, todayDate]);

  const saveGoal = (updated: GoalData) => {
    const stored = getDailyGoals(todayDate);
    const goals: GoalData[] = stored?.goals || [];
    const idx = goals.findIndex((g: GoalData) => g.id === updated.id);
    if (idx !== -1) {
      goals[idx] = updated;
    }
    saveDailyGoals(todayDate, { goals });
    setGoal(updated);
  };

  const handleAdjust = (delta: number) => {
    if (!goal) return;
    requireAuth(() => {
      const newProgress = Math.max(-100, Math.min(100, goal.progressPercent + delta));
      saveGoal({ ...goal, progressPercent: newProgress });
    });
  };

  const handleNotesChange = (value: string) => {
    setNotes(value);
    if (!goal) return;
    requireAuth(() => {
      saveGoal({ ...goal, notes: value });
    });
  };

  const handleComplete = () => {
    if (!goal) return;
    requireAuth(() => {
      saveGoal({ ...goal, completed: true, notes });
      setShowCompleteConfirm(false);
      navigate("/");
    });
  };

  if (!goal) {
    return (
      <Layout title="Цель" showHeader={false}>
        <div className="max-w-[420px] mx-auto px-4 pb-24 pt-6">
          <header className="flex items-center gap-4 mb-6">
            <Link href="/">
              <button
                className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground"
                data-testid="button-back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            </Link>
            <h1 className="text-2xl font-display font-bold text-white">Цель не найдена</h1>
          </header>
          <p className="text-muted-foreground">Эта цель не существует или была удалена.</p>
        </div>
      </Layout>
    );
  }

  const p = goal.progressPercent;
  const isPositive = p > 0;
  const isNegative = p < 0;

  return (
    <Layout title="Цель" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 pt-6 space-y-6">
        <header className="flex items-center gap-4">
          <Link href="/">
            <button
              className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground"
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-display font-bold text-white">Цель дня</h1>
          </div>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className={clsx(
            "p-6 rounded-2xl border relative overflow-hidden transition-all duration-500",
            isPositive && "border-primary/25 bg-primary/[0.04] shadow-[0_0_24px_-4px_hsl(158_64%_52%/0.18)]",
            isNegative && "border-red-400/25 bg-red-500/[0.04] shadow-[0_0_24px_-4px_hsl(0_63%_50%/0.18)]",
            !isPositive && !isNegative && "border-white/10 bg-white/[0.03]"
          )}>
            <p
              className="text-2xl font-display font-bold leading-tight text-white mb-5"
              data-testid="text-goal-title"
            >
              {goal.text}
            </p>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Продвижение</span>
                <span className={clsx("text-lg font-bold", progressColor(p))} data-testid="text-goal-progress">
                  {formatProgress(p)}
                </span>
              </div>

              <div className="h-2 rounded-full bg-white/10 relative overflow-hidden">
                <div className="absolute inset-0 flex">
                  <div className="w-1/2" />
                  <div className="w-px bg-white/20 h-full" />
                  <div className="w-1/2" />
                </div>
                {isPositive && (
                  <div
                    className="absolute top-0 left-1/2 h-full rounded-r-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.abs(p) / 2}%` }}
                  />
                )}
                {isNegative && (
                  <div
                    className="absolute top-0 h-full rounded-l-full bg-red-400 transition-all duration-300"
                    style={{ width: `${Math.abs(p) / 2}%`, right: "50%" }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {PROGRESS_DELTAS.map(d => {
              const isLarge = Math.abs(d) === 25;
              return (
                <button
                  key={d}
                  onClick={() => handleAdjust(d)}
                  disabled={(d < 0 && p <= -100) || (d > 0 && p >= 100)}
                  className={clsx(
                    "relative flex-1 py-3 rounded-xl text-sm font-semibold transition-all duration-200 disabled:opacity-20 disabled:pointer-events-none",
                    d === 0 && "bg-white/[0.06] text-white/40",
                    d > 0 && !isLarge && "bg-primary/[0.08] text-primary/70",
                    d > 0 && isLarge && "bg-primary/[0.14] text-primary",
                    d < 0 && !isLarge && "bg-red-500/[0.08] text-red-400/70",
                    d < 0 && isLarge && "bg-red-500/[0.14] text-red-400",
                  )}
                  data-testid={`button-delta-${d > 0 ? "plus" : d < 0 ? "minus" : ""}${Math.abs(d)}`}
                >
                  {d > 0 ? `+${d}%` : d === 0 ? "0%" : `${d}%`}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">
              Заметки
            </label>
            <textarea
              value={notes}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Добавьте заметки к цели..."
              rows={4}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-4 text-white text-sm placeholder:text-muted-foreground/40 resize-none focus:outline-none focus:border-primary/40 transition-colors"
              data-testid="input-notes"
            />
          </div>

          {!goal.completed && (
            <button
              onClick={() => setShowCompleteConfirm(true)}
              className="w-full py-4 rounded-2xl bg-primary/10 border border-primary/20 text-primary text-lg font-bold flex items-center justify-center gap-2.5 transition-all relative"
              data-testid="button-complete-goal"
            >
              <Check className="w-5 h-5" />
              Цель выполнена
              {!isAuthed && (
                <span className="absolute -top-2 -right-2 bg-white/10 backdrop-blur-sm text-[9px] text-white/60 px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/10">
                  <Lock className="w-2.5 h-2.5" /> Аккаунт
                </span>
              )}
            </button>
          )}
        </motion.div>

        {showCompleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
            onClick={() => setShowCompleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-[360px] p-6 rounded-2xl border border-white/10 bg-[#0c0c0e] space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
                  <Check className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-xl font-display font-bold text-white">Завершить цель?</h3>
                <p className="text-sm text-muted-foreground">
                  Цель будет отмечена как выполненная и скрыта из списка.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCompleteConfirm(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-semibold transition-all"
                  data-testid="button-cancel-complete"
                >
                  Отмена
                </button>
                <button
                  onClick={handleComplete}
                  className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-semibold transition-all"
                  data-testid="button-confirm-complete"
                >
                  Завершить
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
