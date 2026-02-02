import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Check, Activity, BarChart3, History, ClipboardCheck, LayoutDashboard } from "lucide-react";
import { clsx } from "clsx";

export default function Control() {
  const [activeTab, setActiveTab] = useState("stats"); // "test" or "stats"
  const [scores, setScores] = useState({
    energy: 5, sleep: 5, sleepQuality: 5,
    mood: 5, stress: 5, anxiety: 5, calm: 5,
    focus: 5, procrastination: 5, progress: 5, control: 5,
    body: 5, activity: 5, tension: 5,
    studyProgress: 5, taskDifficulty: 5,
    socialQuality: 5, loneliness: 5,
    satisfaction: 5, meaning: 5
  });
  
  const [notes, setNotes] = useState({
    useful: "",
    drain: "",
    insight: ""
  });
  
  const [saved, setSaved] = useState(false);
  const today = new Date().toISOString().split("T")[0];

  const [stats, setStats] = useState({
    todayIndex: null,
    weeklyScores: {},
    eventCounts: {}
  });

  useEffect(() => {
    // Load check-in data
    const allCheckins = JSON.parse(localStorage.getItem("checkins") || "{}");
    const todayData = allCheckins[today];
    if (todayData) {
      if (todayData.scores) setScores(prev => ({ ...prev, ...todayData.scores }));
      if (todayData.notes) setNotes(prev => ({ ...prev, ...todayData.notes }));
    }

    // Load stats
    const checkInList = [];
    const events = JSON.parse(localStorage.getItem("day_events") || "[]");
    
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const data = allCheckins[dateStr];
      if (data) checkInList.push({ ...data, date: dateStr });
    }

    const tData = allCheckins[today];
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

    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentEvents = events.filter(e => e.ts >= weekAgo);
    const eventCounts = recentEvents.reduce((acc, e) => {
      acc[e.kind] = (acc[e.kind] || 0) + 1;
      return acc;
    }, {});

    setStats({
      todayIndex: tOverall ? tOverall.toFixed(1) : null,
      weeklyScores: weeklyAverages,
      eventCounts
    });
  }, [today, activeTab]);

  const handleSave = () => {
    const allCheckins = JSON.parse(localStorage.getItem("checkins") || "{}");
    allCheckins[today] = { scores, notes };
    localStorage.setItem("checkins", JSON.stringify(allCheckins));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const sections = [
    {
      title: "Энергия и сон",
      fields: [
        { key: "energy", label: "Энергия" },
        { key: "sleep", label: "Количество сна" },
        { key: "sleepQuality", label: "Качество сна" }
      ]
    },
    {
      title: "Ментальное состояние",
      fields: [
        { key: "mood", label: "Настроение" },
        { key: "stress", label: "Стресс" },
        { key: "anxiety", label: "Тревога" },
        { key: "calm", label: "Спокойствие" }
      ]
    },
    {
      title: "Продуктивность",
      fields: [
        { key: "focus", label: "Фокус" },
        { key: "procrastination", label: "Прокрастинация" },
        { key: "progress", label: "Прогресс" },
        { key: "control", label: "Чувство контроля" }
      ]
    },
    {
      title: "Тело",
      fields: [
        { key: "body", label: "Общее состояние тела" },
        { key: "activity", label: "Активность" },
        { key: "tension", label: "Напряжение" }
      ]
    },
    {
      title: "Учёба и работа",
      fields: [
        { key: "studyProgress", label: "Прогресс в делах" },
        { key: "taskDifficulty", label: "Сложность задач" }
      ]
    },
    {
      title: "Социальное",
      fields: [
        { key: "socialQuality", label: "Качество общения" },
        { key: "loneliness", label: "Ощущение одиночества" }
      ]
    },
    {
      title: "Смысл",
      fields: [
        { key: "satisfaction", label: "Удовлетворенность" },
        { key: "meaning", label: "Ощущение смысла" }
      ]
    }
  ];

  return (
    <Layout title="Контроль">
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-4">
        {/* Tab Switcher */}
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 mb-8">
          <button
            onClick={() => setActiveTab("test")}
            className={clsx(
              "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
              activeTab === "test" ? "bg-primary text-black" : "text-muted-foreground hover:text-white"
            )}
          >
            <ClipboardCheck className="w-4 h-4" />
            Тест
          </button>
          <button
            onClick={() => setActiveTab("stats")}
            className={clsx(
              "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
              activeTab === "stats" ? "bg-primary text-black" : "text-muted-foreground hover:text-white"
            )}
          >
            <LayoutDashboard className="w-4 h-4" />
            Статистика
          </button>
        </div>

        {activeTab === "test" ? (
          <div className="space-y-12">
            <header>
              <h1 className="text-4xl font-display font-bold text-white">Тест дня</h1>
              <p className="text-muted-foreground mt-2 text-sm uppercase tracking-widest">Глубокий анализ состояния</p>
            </header>

            {sections.map((section, sIdx) => (
              <section key={sIdx} className="space-y-6">
                <h3 className="text-primary font-bold text-xs uppercase tracking-[0.2em] border-b border-primary/20 pb-2">
                  {section.title}
                </h3>
                <div className="space-y-8">
                  {section.fields.map((f) => (
                    <div key={f.key} className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                          {f.label}
                        </label>
                        <span className="text-primary font-bold text-sm">{scores[f.key]}</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={scores[f.key]}
                        onChange={(e) => setScores(prev => ({ ...prev, [f.key]: parseInt(e.target.value) }))}
                        className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                      />
                    </div>
                  ))}
                </div>
              </section>
            ))}

            <section className="space-y-6">
              <h3 className="text-primary font-bold text-xs uppercase tracking-[0.2em] border-b border-primary/20 pb-2">
                Заметки
              </h3>
              <div className="space-y-4">
                {[
                  { key: "useful", label: "Полезное за день", placeholder: "Что удалось сделать?" },
                  { key: "drain", label: "Что забирало силы?", placeholder: "Твои утечки энергии..." },
                  { key: "insight", label: "Инсайт дня", placeholder: "Главная мысль..." }
                ].map((f) => (
                  <div key={f.key} className="space-y-2">
                    <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{f.label}</label>
                    <input
                      type="text"
                      value={notes[f.key]}
                      onChange={(e) => setNotes(prev => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-xl focus:outline-none focus:border-primary transition-colors text-white placeholder:text-muted-foreground/30 text-sm"
                    />
                  </div>
                ))}
              </div>
            </section>

            <button
              onClick={handleSave}
              className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-8 transition-all"
            >
              {saved ? (
                <>
                  <Check className="w-6 h-6" /> Сохранено
                </>
              ) : (
                "Сохранить"
              )}
            </button>
          </div>
        ) : (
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
        )}
      </div>
    </Layout>
  );
}
