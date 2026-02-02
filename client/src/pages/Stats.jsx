import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Activity, BarChart3, History } from "lucide-react";
import { getTodayISO, listCheckinsLastNDays, listEventsLastNDays, getCheckin } from "@/data/dataClient";

export default function Stats() {
  const today = getTodayISO();

  const [stats, setStats] = useState({
    todayIndex: null,
    weeklyScores: {},
    eventCounts: {}
  });

  useEffect(() => {
    // Load check-in data
    const last7Checkins = listCheckinsLastNDays(7);
    const checkInList = last7Checkins.map(c => ({ ...c.payload, date: c.dayISO }));

    const tData = getCheckin(today);
    let tOverall = null;
    if (tData && tData.scores) {
      const s = tData.scores;
      // Simplified index calculation based on core metrics
      tOverall = (s.energy + s.mood + s.focus + s.satisfaction + (11 - s.stress)) / 5;
    }

    const weeklySums = { energy: 0, mood: 0, focus: 0, sleep: 0, stress: 0 };
    checkInList.forEach(c => {
      if (c.scores) {
        Object.keys(weeklySums).forEach(k => {
          if (c.scores[k] !== undefined) weeklySums[k] += c.scores[k];
        });
      }
    });
    
    const weeklyAverages = {};
    if (checkInList.length > 0) {
      Object.keys(weeklySums).forEach(k => {
        weeklyAverages[k] = (weeklySums[k] / checkInList.length).toFixed(1);
      });
    }

    const recentEvents = listEventsLastNDays(7);
    const eventCounts = recentEvents.reduce((acc, e) => {
      acc[e.kind] = (acc[e.kind] || 0) + 1;
      return acc;
    }, {});

    setStats({
      todayIndex: tOverall ? tOverall.toFixed(1) : null,
      weeklyScores: weeklyAverages,
      eventCounts
    });
  }, [today]);

  return (
    <Layout title="Статистика">
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-4">
        <div className="space-y-10">
          <header>
            <h1 className="text-4xl font-display font-bold text-white">Статистика</h1>
            <p className="text-muted-foreground mt-2 text-sm uppercase tracking-widest">Аналитика за неделю</p>
          </header>

          <section>
            <div className="flex items-center gap-2 text-primary mb-4">
              <Activity className="w-5 h-5" />
              <h3 className="text-xs font-bold uppercase tracking-[0.2em]">Состояние сегодня</h3>
            </div>
            <div className="glass-panel p-8 rounded-3xl border border-white/5 bg-white/5 text-center">
              <span className="text-6xl font-display font-bold text-white">
                {stats.todayIndex || "—"}
              </span>
              <p className="text-muted-foreground text-sm mt-2 uppercase tracking-widest">Общий индекс</p>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 text-primary mb-4">
              <BarChart3 className="w-5 h-5" />
              <h3 className="text-xs font-bold uppercase tracking-[0.2em]">Среднее за 7 дней</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Энергия", key: "energy" },
                { label: "Настроение", key: "mood" },
                { label: "Фокус", key: "focus" },
                { label: "Стресс", key: "stress" },
                { label: "Сон", key: "sleep" },
              ].map(s => (
                <div key={s.key} className="glass-panel p-4 rounded-2xl border border-white/5 bg-white/5">
                  <span className="block text-xl font-display font-bold text-white">{stats.weeklyScores[s.key] || "—"}</span>
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{s.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 text-primary mb-4">
              <History className="w-5 h-5" />
              <h3 className="text-xs font-bold uppercase tracking-[0.2em]">События (7дн)</h3>
            </div>
            <div className="space-y-3">
              {[
                { label: "Фокус", key: "focus" },
                { label: "Прокрастинация", key: "procrastination" },
                { label: "Стресс", key: "stress" },
                { label: "Полезное", key: "useful" },
              ].map(e => (
                <div key={e.key} className="flex items-center justify-between p-4 rounded-2xl border border-white/5 bg-white/5">
                  <span className="text-sm font-bold uppercase tracking-widest text-white">{e.label}</span>
                  <span className="text-primary font-bold text-xl">{stats.eventCounts[e.key] || 0}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
