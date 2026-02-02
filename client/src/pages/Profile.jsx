import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Calendar, 
  ChevronRight,
  Activity,
  X,
  ArrowLeft
} from "lucide-react";
import { clsx } from "clsx";
import { Link } from "wouter";

export default function Profile() {
  const [data, setData] = useState({ checkins: {} });
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    const checkins = JSON.parse(localStorage.getItem("checkins") || "{}");
    setData({ checkins });
  }, []);

  const today = new Date().toISOString().split("T")[0];

  const getDayOverall = (checkin) => {
    if (!checkin || !checkin.scores) return null;
    const s = checkin.scores;
    const vals = [s.energy, s.mood, s.focus, s.sleep, (11 - (s.stress || 5))];
    const validVals = vals.filter(v => v !== undefined && v !== null);
    if (validVals.length === 0) return null;
    const avg = validVals.reduce((a, b) => a + b, 0) / validVals.length;
    return Math.round(avg * 10); // scale to 0-100
  };

  const getRangeAvg = (days) => {
    const scores = days
      .map(d => getDayOverall(data.checkins[d]))
      .filter(s => s !== null);
    if (scores.length === 0) return 0;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  };

  const getSphereAvg = (days, formula) => {
    const values = days.map(d => {
      const c = data.checkins[d];
      if (!c || !c.scores) return null;
      return formula(c.scores);
    }).filter(v => v !== null);
    
    if (values.length === 0) return 0;
    return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10);
  };

  const getDays = (offset, length) => {
    return Array.from({ length }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (offset + i));
      return d.toISOString().split("T")[0];
    });
  };

  const last7 = getDays(0, 7);
  const prev7 = getDays(7, 7);
  const last14 = getDays(0, 14);

  const overallToday = getDayOverall(data.checkins[today]);
  
  const getStatus = (val) => {
    if (val >= 70) return { label: "ресурс", color: "text-primary" };
    if (val >= 45) return { label: "норма", color: "text-emerald-400" };
    return { label: "истощение", color: "text-destructive" };
  };

  const spheres = [
    { 
      name: "Продуктивность", 
      calc: (s) => ( (s.focus||5) + (s.progress||5) + (s.control||5) + (11-(s.procrastination||5)) ) / 4 
    },
    { 
      name: "Учёба", 
      calc: (s) => ( (s.studyProgress||5) + (11-(s.taskDifficulty||5)) ) / 2 
    },
    { 
      name: "Тело", 
      calc: (s) => ( (s.body||5) + (s.activity||5) + (11-(s.tension||5)) ) / 3 
    },
    { 
      name: "Ментальное", 
      calc: (s) => ( (s.mood||5) + (s.calm||5) + (11-(s.anxiety||5)) + (11-(s.stress||5)) ) / 4 
    },
    { 
      name: "Общее", 
      calc: (s) => ( (s.energy||5) + (s.mood||5) + (s.focus||5) + (s.sleep||5) + (11-(s.stress||5)) ) / 5 
    }
  ];

  return (
    <Layout title="Профиль" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 space-y-6 pt-6">
        {/* Header with Back Button */}
        <header className="flex items-center gap-4 mb-2">
          <Link href="/focus">
            <button className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-white transition-all">
              <ArrowLeft className="w-5 h-5" />
            </button>
          </Link>
          <h1 className="text-3xl font-display font-bold text-white">Профиль</h1>
        </header>
        {/* Card: Сейчас */}
        <div className="glass-panel p-8 rounded-3xl border border-white/5 bg-white/5 text-center relative overflow-hidden">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-2">Сейчас</span>
          {overallToday !== null ? (
            <>
              <div className="text-7xl font-display font-bold text-white mb-2">{overallToday}</div>
              <div className={clsx("text-sm font-bold uppercase tracking-widest", getStatus(overallToday).color)}>
                {getStatus(overallToday).label}
              </div>
            </>
          ) : (
            <div className="py-4">
              <div className="text-2xl font-display font-bold text-white/20 mb-4">—</div>
              <button className="text-primary text-xs font-bold uppercase tracking-widest border border-primary/20 px-4 py-2 rounded-xl">
                Пройти тест дня
              </button>
            </div>
          )}
        </div>

        {/* Card: Сферы */}
        <div className="grid grid-cols-2 gap-3">
          {spheres.map(sphere => {
            const cur = getSphereAvg(last7, sphere.calc);
            const prev = getSphereAvg(prev7, sphere.calc);
            const delta = cur - prev;
            return (
              <div key={sphere.name} className="glass-panel p-5 rounded-2xl border border-white/5 bg-white/5">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
                  {sphere.name}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-display font-bold text-white">{cur || "—"}</span>
                  {cur > 0 && prev > 0 && (
                    <span className={clsx("text-[10px] font-bold flex items-center", delta >= 0 ? "text-primary" : "text-destructive")}>
                      {delta >= 0 ? "+" : ""}{delta}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Card: История */}
        <div className="glass-panel rounded-2xl border border-white/5 bg-white/5 overflow-hidden">
          <div className="p-4 border-b border-white/5 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-white">История (14д)</span>
          </div>
          <div className="divide-y divide-white/5">
            {last14.map(date => {
              const score = getDayOverall(data.checkins[date]);
              return (
                <button
                  key={date}
                  onClick={() => data.checkins[date] && setSelectedDay({ date, ...data.checkins[date] })}
                  className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors disabled:opacity-30"
                  disabled={!data.checkins[date]}
                >
                  <span className="text-xs text-muted-foreground">{date === today ? "Сегодня" : date}</span>
                  <div className="flex items-center gap-3">
                    {score !== null && <span className="text-sm font-bold text-white">{score}</span>}
                    <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Details Modal */}
        <AnimatePresence>
          {selectedDay && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-6"
              onClick={() => setSelectedDay(null)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-[400px] glass-panel p-8 rounded-3xl border-white/10 space-y-6 max-h-[80vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex justify-between items-start">
                  <h3 className="text-2xl font-display font-bold text-white">{selectedDay.date}</h3>
                  <button onClick={() => setSelectedDay(null)} className="text-muted-foreground hover:text-white">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(selectedDay.scores || {}).map(([k, v]) => (
                    <div key={k} className="bg-white/5 p-2 rounded-lg flex justify-between items-center">
                      <span className="text-[10px] text-muted-foreground uppercase">{k}</span>
                      <span className="text-xs font-bold text-white">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-4 pt-4 border-t border-white/5">
                  {[
                    { label: 'Полезное', val: selectedDay.notes?.useful },
                    { label: 'Утечка', val: selectedDay.notes?.drain },
                    { label: 'Инсайт', val: selectedDay.notes?.insight }
                  ].map(n => n.val && (
                    <div key={n.label}>
                      <span className="text-[10px] font-bold uppercase text-primary tracking-widest block mb-1">{n.label}</span>
                      <p className="text-sm text-white italic">"{n.val}"</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
