import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Check } from "lucide-react";
import { clsx } from "clsx";

const EMOTIONS = [
  { id: "joy", label: "Радость" },
  { id: "interest", label: "Интерес" },
  { id: "irritation", label: "Раздражение" },
  { id: "anger", label: "Гнев" },
  { id: "sadness", label: "Грусть" },
  { id: "gratitude", label: "Благодарность" },
  { id: "inspiration", label: "Вдохновение" },
  { id: "emptiness", label: "Пустота" },
];

const BODY_PARTS = [
  { id: "head", label: "Голова" },
  { id: "neck", label: "Шея" },
  { id: "back", label: "Спина" },
  { id: "legs", label: "Ноги" },
  { id: "stomach", label: "Живот" },
];

const FATIGUE_TYPES = [
  { id: "fatigue", label: "Усталость" },
  { id: "sleepiness", label: "Сонливость" },
  { id: "overstimulation", label: "Перевозбуждение" },
];

export default function CheckIn() {
  const [scores, setScores] = useState({});
  const [emotions, setEmotions] = useState([]);
  const [bodyIssues, setBodyIssues] = useState([]);
  const [fatigue, setFatigue] = useState([]);
  const [habits, setHabits] = useState({});
  const [times, setTimes] = useState({ sleepTime: "", wakeTime: "" });
  const [notes, setNotes] = useState({ helpful: "", draining: "", insight: "", changeIdea: "" });
  
  const [saved, setSaved] = useState(false);
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const allCheckins = JSON.parse(localStorage.getItem("checkins") || "{}");
    const todayData = allCheckins[today];
    if (todayData) {
      if (todayData.scores) setScores(todayData.scores);
      if (todayData.emotions) setEmotions(todayData.emotions);
      if (todayData.bodyIssues) setBodyIssues(todayData.bodyIssues);
      if (todayData.habits) setHabits(todayData.habits);
      if (todayData.times) setTimes(todayData.times);
      if (todayData.notes) setNotes(todayData.notes);
      if (todayData.fatigue) setFatigue(todayData.fatigue);
    }
  }, [today]);

  const handleSave = () => {
    const allCheckins = JSON.parse(localStorage.getItem("checkins") || "{}");
    allCheckins[today] = { scores, emotions, bodyIssues, habits, times, notes, fatigue };
    localStorage.setItem("checkins", JSON.stringify(allCheckins));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleItem = (list, setList, item) => {
    setList(prev => prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]);
  };

  const sections = [
    {
      title: "1) Сон и восстановление",
      fields: [
        { key: "sleepAmount", label: "Количество сна", type: "range" },
        { key: "sleepQuality", label: "Качество сна", type: "range" },
        { key: "morningRecovery", label: "Восстановление утром", type: "range" },
        { key: "wokeAtNight", label: "Просыпался ночью", type: "binary" },
        { key: "hardToFallAsleep", label: "Тяжело уснуть", type: "binary" },
        { key: "phoneBeforeSleep", label: "Телефон перед сном", type: "binary" },
      ],
      timeFields: [
        { key: "sleepTime", label: "Время сна" },
        { key: "wakeTime", label: "Время подъема" },
      ]
    },
    {
      title: "2) Энергия в течение дня",
      fields: [
        { key: "energyMorning", label: "Энергия утром", type: "range" },
        { key: "energyDay", label: "Энергия днем", type: "range" },
        { key: "energyEvening", label: "Энергия вечером", type: "range" },
        { key: "energyDrop", label: "Провал энергии", type: "binary" },
        { key: "energySpike", label: "Скачок энергии", type: "binary" },
      ],
      checkboxes: { list: FATIGUE_TYPES, state: fatigue, setState: setFatigue }
    },
    {
      title: "3) Физическое состояние",
      fields: [
        { key: "bodyFeeling", label: "Ощущение тела", type: "range" },
        { key: "bodyTension", label: "Напряжение", type: "range" },
        { key: "painLevel", label: "Уровень боли", type: "range" },
        { key: "mobility", label: "Подвижность", type: "range" },
      ],
      checkboxes: { list: BODY_PARTS, state: bodyIssues, setState: setBodyIssues }
    },
    {
      title: "4) Ментальное состояние",
      fields: [
        { key: "mood", label: "Настроение", type: "range" },
        { key: "stress", label: "Стресс", type: "range" },
        { key: "anxiety", label: "Тревога", type: "range" },
        { key: "calm", label: "Спокойствие", type: "range" },
        { key: "mentalClarity", label: "Ясность ума", type: "range" },
        { key: "emotionalStability", label: "Эмоц. стабильность", type: "range" },
        { key: "overloadFeeling", label: "Чувство перегруза", type: "binary" },
        { key: "controlFeeling", label: "Чувство контроля", type: "binary" },
      ]
    },
    {
      title: "5) Фокус и внимание",
      fields: [
        { key: "focusAbility", label: "Способность фокусироваться", type: "range" },
        { key: "attentionStability", label: "Стабильность внимания", type: "range" },
        { key: "distractionLevel", label: "Уровень отвлечения", type: "range" },
        { key: "focusDepth", label: "Глубина фокуса", type: "range" },
        { key: "deepFocusSession", label: "Сессия глубокого фокуса", type: "binary" },
        { key: "taskSwitching", label: "Переключение задач", type: "binary" },
      ]
    },
    {
      title: "6) Прокрастинация и сопротивление",
      fields: [
        { key: "startResistance", label: "Сопротивление старту", type: "range" },
        { key: "avoidance", label: "Избегание", type: "range" },
        { key: "delayImpulse", label: "Импульс отложить", type: "range" },
        { key: "postponedImportant", label: "Отложил важное", type: "binary" },
        { key: "pseudoBusyness", label: "Псевдозанятость", type: "binary" },
      ]
    },
    {
      title: "7) Продуктивность и результат",
      fields: [
        { key: "goalProgress", label: "Прогресс к целям", type: "range" },
        { key: "dayEfficiency", label: "Эффективность дня", type: "range" },
        { key: "taskControl", label: "Контроль задач", type: "range" },
        { key: "completionFeeling", label: "Чувство завершенности", type: "range" },
        { key: "mainTaskDone", label: "Главная задача выполнена", type: "binary" },
        { key: "dayMovedForward", label: "День продвинул вперед", type: "binary" },
      ]
    },
    {
      title: "8) Работа / учёба",
      fields: [
        { key: "workProgress", label: "Прогресс в работе", type: "range" },
        { key: "taskDifficulty", label: "Сложность задач", type: "range" },
        { key: "resultSatisfaction", label: "Удовлетворение рез-том", type: "range" },
        { key: "growthFeeling", label: "Чувство роста", type: "binary" },
        { key: "stuckFeeling", label: "Чувство тупика", type: "binary" },
      ]
    },
    {
      title: "9) Социальное состояние",
      fields: [
        { key: "socialQuality", label: "Качество общения", type: "range" },
        { key: "supportFeeling", label: "Чувство поддержки", type: "range" },
        { key: "loneliness", label: "Одиночество", type: "range" },
        { key: "emotionalCloseness", label: "Эмоц. близость", type: "range" },
        { key: "meaningfulContact", label: "Значимый контакт", type: "binary" },
        { key: "conflict", label: "Конфликт", type: "binary" },
      ]
    },
    {
      title: "10) Эмоции дня",
      checkboxes: { list: EMOTIONS, state: emotions, setState: setEmotions }
    },
    {
      title: "11) Поведение и привычки",
      fields: [
        { key: "physicalActivity", label: "Физ. активность", type: "binary", isHabit: true },
        { key: "walk", label: "Прогулка", type: "binary", isHabit: true },
        { key: "alcohol", label: "Алкоголь", type: "binary", isHabit: true },
        { key: "overeating", label: "Переедание", type: "binary", isHabit: true },
        { key: "meditation", label: "Медитация", type: "binary", isHabit: true },
        { key: "nutritionQuality", label: "Качество питания", type: "range" },
        { key: "selfCare", label: "Забота о себе", type: "range" },
      ]
    },
    {
      title: "12) Смысл и оценка дня",
      fields: [
        { key: "daySatisfaction", label: "Удовлетворенность днем", type: "range" },
        { key: "meaningFeeling", label: "Ощущение смысла", type: "range" },
        { key: "ownershipFeeling", label: "Ощущение владения днем", type: "range" },
        { key: "repeatDayDesire", label: "Желание повторить день", type: "range" },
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
              
              <div className="space-y-6">
                {section.fields?.map((f) => (
                  <div key={f.key} className="space-y-3">
                    {f.type === "range" ? (
                      <>
                        <div className="flex justify-between items-center">
                          <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                            {f.label}
                          </label>
                          <span className="text-primary font-bold text-sm">{scores[f.key] || 5}</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={scores[f.key] || 5}
                          onChange={(e) => setScores(prev => ({ ...prev, [f.key]: parseInt(e.target.value) }))}
                          className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                        />
                      </>
                    ) : (
                      <div className="flex justify-between items-center">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                          {f.label}
                        </label>
                        <button
                          onClick={() => {
                            if (f.isHabit) {
                              setHabits(prev => ({ ...prev, [f.key]: !prev[f.key] }));
                            } else {
                              setScores(prev => ({ ...prev, [f.key]: !prev[f.key] }));
                            }
                          }}
                          className={clsx(
                            "w-12 h-6 rounded-full transition-colors relative",
                            (f.isHabit ? habits[f.key] : scores[f.key]) ? "bg-primary" : "bg-white/10"
                          )}
                        >
                          <div className={clsx(
                            "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                            (f.isHabit ? habits[f.key] : scores[f.key]) ? "left-7" : "left-1"
                          )} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {section.timeFields?.map(f => (
                  <div key={f.key} className="flex justify-between items-center">
                    <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{f.label}</label>
                    <input
                      type="time"
                      value={times[f.key] || ""}
                      onChange={(e) => setTimes(prev => ({ ...prev, [f.key]: e.target.value }))}
                      className="bg-white/5 border border-white/10 px-3 py-1 rounded-lg text-white text-sm focus:outline-none focus:border-primary"
                    />
                  </div>
                ))}

                {section.checkboxes && (
                  <div className="flex flex-wrap gap-2">
                    {section.checkboxes.list.map(item => (
                      <button
                        key={item.id}
                        onClick={() => toggleItem(section.checkboxes.state, section.checkboxes.setState, item.id)}
                        className={clsx(
                          "px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border",
                          section.checkboxes.state.includes(item.id)
                            ? "bg-primary border-primary text-black"
                            : "bg-transparent border-white/10 text-muted-foreground"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ))}

          <section className="space-y-6">
            <h3 className="text-primary font-bold text-xs uppercase tracking-[0.2em] border-b border-primary/20 pb-2">
              13) Рефлексия
            </h3>
            <div className="space-y-4">
              {[
                { key: "helpful", label: "Полезное за день", placeholder: "Что удалось сделать?" },
                { key: "drain", label: "Что забирало силы?", placeholder: "Твои утечки энергии..." },
                { key: "insight", label: "Инсайт дня", placeholder: "Главная мысль..." },
                { key: "changeIdea", label: "Идея изменений", placeholder: "Что изменить завтра?" }
              ].map((f) => (
                <div key={f.key} className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{f.label}</label>
                  <textarea
                    value={notes[f.key]}
                    onChange={(e) => setNotes(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-xl focus:outline-none focus:border-primary transition-colors text-white placeholder:text-muted-foreground/30 text-sm min-h-[80px] resize-none"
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
