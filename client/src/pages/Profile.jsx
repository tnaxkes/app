import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Download, 
  Trash2, 
  Calendar, 
  ChevronRight,
  Info
} from "lucide-react";
import { clsx } from "clsx";
import { Link } from "wouter";

export default function Profile() {
  const [data, setData] = useState({
    checkins: {},
    events: []
  });
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    const checkins = JSON.parse(localStorage.getItem("checkins") || "{}");
    const events = JSON.parse(localStorage.getItem("day_events") || "[]");
    setData({ checkins, events });
  }, []);

  const today = new Date().toISOString().split("T")[0];
  const todayCheckin = data.checkins[today];

  const getOverall = (scores) => {
    if (!scores) return 0;
    return Math.round((scores.energy + scores.mood + scores.focus + scores.sleep + (11 - scores.stress)) / 5);
  };

  const calculateAverages = (days) => {
    const averages = { productivity: 0, study: 0, sport: 0, mental: 0, overall: 0 };
    let count = 0;

    days.forEach(date => {
      const checkin = data.checkins[date];
      if (checkin && checkin.scores) {
        const s = checkin.scores;
        averages.productivity += (s.focus + s.progress + s.control + (11 - s.procrastination)) / 4;
        averages.study += (s.studyProgress + (11 - s.taskDifficulty)) / 2;
        averages.sport += (s.body + s.activity + (11 - s.tension)) / 3;
        averages.mental += (s.mood + s.calm + (11 - s.anxiety) + (11 - s.stress)) / 4;
        averages.overall += getOverall(s);
        count++;
      }
    });

    if (count === 0) return averages;
    Object.keys(averages).forEach(k => averages[k] /= count);
    return averages;
  };

  const getDaysInRange = (offset, length) => {
    const days = [];
    for (let i = 0; i < length; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (offset + i));
      days.push(d.toISOString().split("T")[0]);
    }
    return days;
  };

  const last7Days = getDaysInRange(0, 7);
  const prev7Days = getDaysInRange(7, 7);
  const currentAverages = calculateAverages(last7Days);
  const pastAverages = calculateAverages(prev7Days);

  const getStatus = (score) => {
    if (score >= 8) return { label: "Ресурс", color: "text-primary" };
    if (score >= 5) return { label: "Норма", color: "text-emerald-400" };
    return { label: "Истощение", color: "text-destructive" };
  };

  const overallToday = todayCheckin ? getOverall(todayCheckin.scores) : null;
  const status = overallToday ? getStatus(overallToday) : null;

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `whoop_data_${today}.json`;
    a.click();
  };

  const clearData = () => {
    if (confirm("Вы уверены, что хотите удалить все данные? Это действие необратимо.")) {
      localStorage.removeItem("checkins");
      localStorage.removeItem("day_events");
      setData({ checkins: {}, events: [] });
    }
  };

  const spheres = [
    { name: "Продуктивность", key: "productivity" },
    { name: "Учёба", key: "study" },
    { name: "Тело", key: "sport" },
    { name: "Ментальное", key: "mental" },
    { name: "Общее", key: "overall" },
  ];

  const last14Days = getDaysInRange(0, 14);

  return (
    <Layout title="Профиль">
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground space-y-6 pt-4">
        {/* Card 1: Сейчас */}
        <section className="glass-panel p-8 rounded-3xl border border-white/5 bg-white/5 relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center text-center">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-4">Сейчас</span>
            {overallToday ? (
              <>
                <div className="text-7xl font-display font-bold text-white mb-2">{overallToday}</div>
                <div className={clsx("text-sm font-bold uppercase tracking-widest", status.color)}>
                  {status.label}
                </div>
              </>
            ) : (
              <Link href="/control" className="w-full">
                <button className="btn-primary w-full py-4 text-sm font-bold uppercase tracking-widest">
                  Пройти тест дня
                </button>
              </Link>
            )}
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-5">
            <Activity className="w-32 h-32 text-white" />
          </div>
        </section>

        {/* Card 2: Сферы */}
        <section className="grid grid-cols-2 gap-3">
          {spheres.map(s => {
            const current = currentAverages[s.key];
            const past = pastAverages[s.key];
            const delta = current - past;
            return (
              <div key={s.key} className="glass-panel p-5 rounded-2xl border border-white/5 bg-white/5 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">
                  {s.name}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-display font-bold text-white">
                    {current > 0 ? current.toFixed(1) : "—"}
                  </span>
                  {current > 0 && past > 0 && (
                    <span className={clsx(
                      "text-[10px] font-bold flex items-center",
                      delta >= 0 ? "text-primary" : "text-destructive"
                    )}>
                      {delta >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {Math.abs(delta).toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Card 3: История */}
        <section className="glass-panel rounded-2xl border border-white/5 bg-white/5 overflow-hidden">
          <div className="p-4 border-b border-white/5 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-white">История</span>
          </div>
          <div className="divide-y divide-white/5 max-h-[300px] overflow-y-auto no-scrollbar">
            {last14Days.map(date => {
              const checkin = data.checkins[date];
              const score = checkin ? getOverall(checkin.scores) : null;
              return (
                <button
                  key={date}
                  disabled={!checkin}
                  onClick={() => setSelectedDay({ date, ...checkin })}
                  className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors disabled:opacity-30"
                >
                  <span className="text-xs text-muted-foreground">{date === today ? "Сегодня" : date}</span>
                  <div className="flex items-center gap-3">
                    {score && <span className="text-sm font-bold text-white">{score}</span>}
                    <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Card 4: Данные */}
        <section className="grid grid-cols-2 gap-3">
          <button
            onClick={exportData}
            className="flex items-center justify-center gap-2 p-4 rounded-2xl border border-white/5 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-white transition-colors"
          >
            <Download className="w-4 h-4" /> Экспорт JSON
          </button>
          <button
            onClick={clearData}
            className="flex items-center justify-center gap-2 p-4 rounded-2xl border border-destructive/20 bg-destructive/5 text-[10px] font-bold uppercase tracking-widest text-destructive hover:bg-destructive/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Очистить
          </button>
        </section>

        {/* Modal: Day Details */}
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
                className="w-full max-w-[420px] glass-panel p-8 rounded-3xl border-white/10 space-y-6 overflow-y-auto max-h-[80vh] no-scrollbar"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-display font-bold text-white">{selectedDay.date}</h3>
                    <p className="text-primary text-sm font-bold">Индекс: {getOverall(selectedDay.scores)}</p>
                  </div>
                  <button onClick={() => setSelectedDay(null)} className="text-muted-foreground hover:text-white">
                    <Trash2 className="w-5 h-5 rotate-45" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(selectedDay.scores).map(([k, v]) => (
                      <div key={k} className="bg-white/5 p-2 rounded-lg flex justify-between items-center">
                        <span className="text-[10px] text-muted-foreground uppercase">{k}</span>
                        <span className="text-xs font-bold text-white">{v}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="space-y-4 pt-4 border-t border-white/5">
                    {['useful', 'drain', 'insight'].map(k => (
                      <div key={k}>
                        <span className="text-[10px] font-bold uppercase text-primary tracking-widest block mb-1">
                          {k === 'useful' ? 'Полезное' : k === 'drain' ? 'Утечка' : 'Инсайт'}
                        </span>
                        <p className="text-sm text-white italic">"{selectedDay.notes[k] || '—'}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
