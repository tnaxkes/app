import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Check } from "lucide-react";

export default function CheckIn() {
  const [scores, setScores] = useState({
    energy: 5,
    mood: 5,
    focus: 5,
    stress: 5,
    sleep: 5
  });
  const [notes, setNotes] = useState({
    useful: "",
    hindrance: "",
    insight: ""
  });
  const [saved, setSaved] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const allCheckins = JSON.parse(localStorage.getItem("checkins") || "{}");
    const todayData = allCheckins[today];
    if (todayData) {
      setScores(todayData.scores);
      setNotes(todayData.notes);
    }
  }, [today]);

  const handleSave = () => {
    const allCheckins = JSON.parse(localStorage.getItem("checkins") || "{}");
    allCheckins[today] = { scores, notes };
    localStorage.setItem("checkins", JSON.stringify(allCheckins));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const sliders = [
    { key: "energy", label: "Энергия" },
    { key: "mood", label: "Настроение" },
    { key: "focus", label: "Фокус" },
    { key: "stress", label: "Стресс" },
    { key: "sleep", label: "Сон" }
  ];

  const noteFields = [
    { key: "useful", label: "Что полезного сделал?", placeholder: "Твои достижения..." },
    { key: "hindrance", label: "Что мешало?", placeholder: "Трудности..." },
    { key: "insight", label: "Инсайт дня", placeholder: "Главная мысль..." }
  ];

  return (
    <Layout title="Тест">
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground space-y-10 pt-4">
        <header>
          <h1 className="text-4xl font-display font-bold text-white">Тест дня</h1>
          <p className="text-muted-foreground mt-2 text-sm uppercase tracking-widest">Твое состояние сегодня</p>
        </header>

        <section className="space-y-8">
          {sliders.map((s) => (
            <div key={s.key} className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{s.label}</label>
                <span className="text-primary font-bold">{scores[s.key]}</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={scores[s.key]}
                onChange={(e) => setScores(prev => ({ ...prev, [s.key]: parseInt(e.target.value) }))}
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
          ))}
        </section>

        <section className="space-y-8">
          {noteFields.map((f) => (
            <div key={f.key} className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{f.label}</label>
              <textarea
                value={notes[f.key]}
                onChange={(e) => setNotes(prev => ({ ...prev, [f.key]: e.target.value }))}
                placeholder={f.placeholder}
                className="w-full bg-white/5 border border-white/10 p-4 rounded-xl focus:outline-none focus:border-primary transition-colors text-white resize-none min-h-[80px]"
              />
            </div>
          ))}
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
    </Layout>
  );
}
