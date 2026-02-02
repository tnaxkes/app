import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Check, Activity, BarChart3, History, ClipboardCheck, LayoutDashboard } from "lucide-react";
import { clsx } from "clsx";
import { useLocation } from "wouter";

export default function CheckIn() {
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

  useEffect(() => {
    // Load check-in data
    const allCheckins = JSON.parse(localStorage.getItem("checkins") || "{}");
    const todayData = allCheckins[today];
    if (todayData) {
      if (todayData.scores) setScores(prev => ({ ...prev, ...todayData.scores }));
      if (todayData.notes) setNotes(prev => ({ ...prev, ...todayData.notes }));
    }
  }, [today]);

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
    <Layout title="Тест дня">
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-4">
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
      </div>
    </Layout>
  );
}
