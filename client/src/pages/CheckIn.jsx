import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Check, ChevronDown, ChevronUp, Lock } from "lucide-react";
import { clsx } from "clsx";
import { GlowCard } from "@/components/GlowCard";
import { useAuth } from "@/contexts/AuthContext";
import { getTodayISO, getCheckin, saveCheckin } from "@/data/dataClient";

const SECTION_GLOWS = [
  "purple", "orange", "green", "blue", "emerald",
  "red", "green", "blue", "purple", "orange",
  "emerald", "gray", "blue"
];

const EMOTIONS = [
  { id: "joy", label: "Радость" },
  { id: "interest", label: "Интерес" },
  { id: "irritation", label: "Раздражение" },
  { id: "anger", label: "Гнев" },
  { id: "sadness", label: "Грусть" },
  { id: "gratitude", label: "Благодарность" },
  { id: "inspiration", label: "Вдохновение" },
  { id: "emptiness", label: "Пустота" },
  { id: "anxiety", label: "Тревога" },
  { id: "peace", label: "Покой" },
];

const DEFAULT_DATA = {
  sleep: {
    hours: 7,
    quality: 5,
    recovery: 5,
    wokeAtNight: false,
    hardToFallAsleep: false,
    phoneBeforeSleep: false,
    sleepTime: "",
    wakeTime: ""
  },
  energy: {
    morning: 5,
    day: 5,
    evening: 5,
    drop: false,
    spike: false
  },
  physical: {
    bodyFeeling: 5,
    mobility: 5,
    hadMovement: false,
    activityType: "nothing",
    activityMinutes: 0,
    activityPlanning: "none",
    skippedDueToBusy: false
  },
  mental: {
    mood: 5,
    stress: 5,
    calm: 5,
    stability: 5,
    overload: false,
    control: false
  },
  focus: {
    ability: 5,
    attention: 5,
    distraction: 5,
    depth: 5,
    deepSession: false,
    switching: false
  },
  procrastination: {
    resistance: 5,
    avoidance: 5,
    delayImpulse: 5,
    postponedImportant: false,
    pseudoBusyness: false
  },
  productivity: {
    goalProgress: 5,
    efficiency: 5,
    taskControl: 5,
    completion: 5,
    mainTaskDone: false,
    movedForward: false
  },
  work: {
    progress: 5,
    difficulty: 5,
    satisfaction: 5,
    growth: false
  },
  social: {
    quality: 5,
    support: 5,
    loneliness: 5,
    closeness: 5,
    meaningfulContact: false,
    conflict: false
  },
  emotions: [],
  habits: {
    physicalActivity: false,
    walk: false,
    alcohol: false,
    overeating: false,
    meditation: false,
    nutritionQuality: 5,
    selfCare: 5,
    water: 0,
    steps: 0,
    screenTime: 0
  },
  meaning: {
    satisfaction: 5,
    ownership: 5,
    repeatDesire: 5
  },
  reflection: {
    helpful: "",
    draining: "",
    insight: "",
    changeIdea: ""
  }
};

export default function CheckIn() {
  const today = getTodayISO();
  const [data, setData] = useState(DEFAULT_DATA);
  const [saved, setSaved] = useState(false);
  const [expandedSections, setExpandedSections] = useState(() => {
    const initial = {};
    for (let i = 0; i < 13; i++) initial[i] = true;
    return initial;
  });

  useEffect(() => {
    const todayData = getCheckin(today);
    if (todayData) {
      setData(prev => ({
        ...DEFAULT_DATA,
        ...todayData,
        sleep: { ...DEFAULT_DATA.sleep, ...todayData.sleep },
        energy: { ...DEFAULT_DATA.energy, ...todayData.energy },
        physical: { ...DEFAULT_DATA.physical, ...todayData.physical },
        mental: { ...DEFAULT_DATA.mental, ...todayData.mental },
        focus: { ...DEFAULT_DATA.focus, ...todayData.focus },
        procrastination: { ...DEFAULT_DATA.procrastination, ...todayData.procrastination },
        productivity: { ...DEFAULT_DATA.productivity, ...todayData.productivity },
        work: { ...DEFAULT_DATA.work, ...todayData.work },
        social: { ...DEFAULT_DATA.social, ...todayData.social },
        habits: { ...DEFAULT_DATA.habits, ...todayData.habits },
        meaning: { ...DEFAULT_DATA.meaning, ...todayData.meaning },
        reflection: { ...DEFAULT_DATA.reflection, ...todayData.reflection },
        emotions: todayData.emotions || []
      }));
    }
  }, [today]);

  const { requireAuth, isAuthed } = useAuth();

  const handleSave = () => {
    requireAuth(() => {
      saveCheckin(today, data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  const updateSection = (section, key, value) => {
    setData(prev => ({
      ...prev,
      [section]: { ...prev[section], [key]: value }
    }));
  };

  const toggleEmotion = (id) => {
    setData(prev => ({
      ...prev,
      emotions: prev.emotions.includes(id) 
        ? prev.emotions.filter(e => e !== id) 
        : [...prev.emotions, id]
    }));
  };

  const toggleSection = (idx) => {
    setExpandedSections(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const ScaleInput = ({ value, onChange, label, min = 1, max = 10, testId }) => (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{label}</label>
        <span className="text-primary font-bold text-sm" data-testid={`value-${testId}`}>{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
        data-testid={`slider-${testId}`}
      />
    </div>
  );

  const Toggle = ({ value, onChange, label, testId }) => (
    <div className="flex justify-between items-center py-1">
      <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{label}</label>
      <button
        onClick={() => onChange(!value)}
        className={clsx(
          "w-12 h-6 rounded-full transition-colors relative",
          value ? "bg-primary" : "bg-white/10"
        )}
        data-testid={`toggle-${testId}`}
      >
        <div className={clsx(
          "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
          value ? "left-7" : "left-1"
        )} />
      </button>
    </div>
  );

  const NumberInput = ({ value, onChange, label, min = 0, max = 100, unit = "", testId }) => (
    <div className="flex justify-between items-center py-1">
      <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Math.min(max, Math.max(min, parseInt(e.target.value) || 0)))}
          className="w-16 bg-white/5 border border-white/10 px-2 py-1 rounded-lg text-white text-sm focus:outline-none focus:border-primary text-center"
          data-testid={`input-${testId}`}
        />
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>
    </div>
  );

  const SelectInput = ({ value, onChange, label, options, testId }) => (
    <div className="space-y-2">
      <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map(opt => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={clsx(
              "px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border",
              value === opt.value
                ? "bg-primary border-primary text-black"
                : "bg-transparent border-white/10 text-muted-foreground"
            )}
            data-testid={`select-${testId}-${opt.value}`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  const TimeInput = ({ value, onChange, label, testId }) => (
    <div className="flex justify-between items-center py-1">
      <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{label}</label>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-white/5 border border-white/10 px-3 py-1 rounded-lg text-white text-sm focus:outline-none focus:border-primary"
        data-testid={`time-${testId}`}
      />
    </div>
  );

  const MultiSelect = ({ items, selected, onToggle, testIdPrefix }) => (
    <div className="flex flex-wrap gap-2 pt-2">
      {items.map(item => (
        <button
          key={item.id}
          onClick={() => onToggle(item.id)}
          className={clsx(
            "px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border",
            selected.includes(item.id)
              ? "bg-primary border-primary text-black"
              : "bg-transparent border-white/10 text-muted-foreground"
          )}
          data-testid={`${testIdPrefix}-${item.id}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  const SectionHeader = ({ title, idx, isExpanded }) => (
    <button
      onClick={() => toggleSection(idx)}
      className="w-full flex justify-between items-center text-primary font-bold text-xs uppercase tracking-[0.2em] border-b border-primary/20 pb-2"
      data-testid={`section-toggle-${idx}`}
    >
      <span>{title}</span>
      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
    </button>
  );

  const sections = [
    {
      title: "1) Сон и восстановление",
      content: (
        <div className="space-y-4">
          <NumberInput 
            value={data.sleep.hours} 
            onChange={(v) => updateSection("sleep", "hours", v)} 
            label="Часов сна" 
            min={0} 
            max={12} 
            unit="ч" 
          />
          <ScaleInput 
            value={data.sleep.quality} 
            onChange={(v) => updateSection("sleep", "quality", v)} 
            label="Качество сна" 
          />
          <ScaleInput 
            value={data.sleep.recovery} 
            onChange={(v) => updateSection("sleep", "recovery", v)} 
            label="Восстановление утром" 
          />
          <TimeInput 
            value={data.sleep.sleepTime} 
            onChange={(v) => updateSection("sleep", "sleepTime", v)} 
            label="Время сна" 
          />
          <TimeInput 
            value={data.sleep.wakeTime} 
            onChange={(v) => updateSection("sleep", "wakeTime", v)} 
            label="Время подъёма" 
          />
          <Toggle 
            value={data.sleep.wokeAtNight} 
            onChange={(v) => updateSection("sleep", "wokeAtNight", v)} 
            label="Просыпался ночью" 
          />
          <Toggle 
            value={data.sleep.hardToFallAsleep} 
            onChange={(v) => updateSection("sleep", "hardToFallAsleep", v)} 
            label="Тяжело уснуть" 
          />
          <Toggle 
            value={data.sleep.phoneBeforeSleep} 
            onChange={(v) => updateSection("sleep", "phoneBeforeSleep", v)} 
            label="Телефон перед сном" 
          />
        </div>
      )
    },
    {
      title: "2) Энергия в течение дня",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.energy.morning} 
            onChange={(v) => updateSection("energy", "morning", v)} 
            label="Энергия утром" 
          />
          <ScaleInput 
            value={data.energy.day} 
            onChange={(v) => updateSection("energy", "day", v)} 
            label="Энергия днём" 
          />
          <ScaleInput 
            value={data.energy.evening} 
            onChange={(v) => updateSection("energy", "evening", v)} 
            label="Энергия вечером" 
          />
          <Toggle 
            value={data.energy.drop} 
            onChange={(v) => updateSection("energy", "drop", v)} 
            label="Провал энергии" 
          />
          <Toggle 
            value={data.energy.spike} 
            onChange={(v) => updateSection("energy", "spike", v)} 
            label="Скачок энергии" 
          />
        </div>
      )
    },
    {
      title: "3) Физическое состояние",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.physical.bodyFeeling} 
            onChange={(v) => updateSection("physical", "bodyFeeling", v)} 
            label="Ощущение тела" 
          />
          <ScaleInput 
            value={data.physical.mobility} 
            onChange={(v) => updateSection("physical", "mobility", v)} 
            label="Подвижность" 
          />
          <Toggle 
            value={data.physical.hadMovement} 
            onChange={(v) => updateSection("physical", "hadMovement", v)} 
            label="Было физическое движение" 
            testId="had-movement"
          />
          <SelectInput
            value={data.physical.activityType}
            onChange={(v) => updateSection("physical", "activityType", v)}
            label="Тип физической активности"
            testId="activity-type"
            options={[
              { value: "walk", label: "Прогулка" },
              { value: "workout", label: "Тренировка" },
              { value: "stretch", label: "Растяжка" },
              { value: "mixed", label: "Смешанная" },
              { value: "nothing", label: "Ничего" },
            ]}
          />
          <NumberInput 
            value={data.physical.activityMinutes} 
            onChange={(v) => updateSection("physical", "activityMinutes", v)} 
            label="Минут активности" 
            min={0} 
            max={300} 
            unit="мин"
            testId="activity-minutes"
          />
          <SelectInput
            value={data.physical.activityPlanning}
            onChange={(v) => updateSection("physical", "activityPlanning", v)}
            label="Активность была"
            testId="activity-planning"
            options={[
              { value: "planned", label: "Запланированная" },
              { value: "spontaneous", label: "Спонтанная" },
              { value: "none", label: "Не было" },
            ]}
          />
          <Toggle 
            value={data.physical.skippedDueToBusy} 
            onChange={(v) => updateSection("physical", "skippedDueToBusy", v)} 
            label="Пропустил из-за занятости" 
            testId="skipped-busy"
          />
        </div>
      )
    },
    {
      title: "4) Ментальное состояние",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.mental.mood} 
            onChange={(v) => updateSection("mental", "mood", v)} 
            label="Настроение" 
          />
          <ScaleInput 
            value={data.mental.stress} 
            onChange={(v) => updateSection("mental", "stress", v)} 
            label="Стресс" 
          />
          <ScaleInput 
            value={data.mental.calm} 
            onChange={(v) => updateSection("mental", "calm", v)} 
            label="Спокойствие" 
          />
          <ScaleInput 
            value={data.mental.stability} 
            onChange={(v) => updateSection("mental", "stability", v)} 
            label="Эмоц. стабильность" 
          />
          <Toggle 
            value={data.mental.overload} 
            onChange={(v) => updateSection("mental", "overload", v)} 
            label="Чувство перегруза" 
          />
          <Toggle 
            value={data.mental.control} 
            onChange={(v) => updateSection("mental", "control", v)} 
            label="Чувство контроля" 
          />
        </div>
      )
    },
    {
      title: "5) Фокус и внимание",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.focus.ability} 
            onChange={(v) => updateSection("focus", "ability", v)} 
            label="Способность фокусироваться" 
          />
          <ScaleInput 
            value={data.focus.attention} 
            onChange={(v) => updateSection("focus", "attention", v)} 
            label="Стабильность внимания" 
          />
          <ScaleInput 
            value={data.focus.distraction} 
            onChange={(v) => updateSection("focus", "distraction", v)} 
            label="Уровень отвлечения" 
          />
          <ScaleInput 
            value={data.focus.depth} 
            onChange={(v) => updateSection("focus", "depth", v)} 
            label="Глубина фокуса" 
          />
          <Toggle 
            value={data.focus.deepSession} 
            onChange={(v) => updateSection("focus", "deepSession", v)} 
            label="Сессия глубокого фокуса" 
          />
          <Toggle 
            value={data.focus.switching} 
            onChange={(v) => updateSection("focus", "switching", v)} 
            label="Переключение задач" 
          />
        </div>
      )
    },
    {
      title: "6) Прокрастинация",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.procrastination.resistance} 
            onChange={(v) => updateSection("procrastination", "resistance", v)} 
            label="Сопротивление старту" 
          />
          <ScaleInput 
            value={data.procrastination.avoidance} 
            onChange={(v) => updateSection("procrastination", "avoidance", v)} 
            label="Избегание" 
          />
          <ScaleInput 
            value={data.procrastination.delayImpulse} 
            onChange={(v) => updateSection("procrastination", "delayImpulse", v)} 
            label="Импульс отложить" 
          />
          <Toggle 
            value={data.procrastination.postponedImportant} 
            onChange={(v) => updateSection("procrastination", "postponedImportant", v)} 
            label="Отложил важное" 
          />
          <Toggle 
            value={data.procrastination.pseudoBusyness} 
            onChange={(v) => updateSection("procrastination", "pseudoBusyness", v)} 
            label="Псевдозанятость" 
          />
        </div>
      )
    },
    {
      title: "7) Продуктивность",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.productivity.goalProgress} 
            onChange={(v) => updateSection("productivity", "goalProgress", v)} 
            label="Прогресс к целям" 
          />
          <ScaleInput 
            value={data.productivity.efficiency} 
            onChange={(v) => updateSection("productivity", "efficiency", v)} 
            label="Эффективность дня" 
          />
          <ScaleInput 
            value={data.productivity.taskControl} 
            onChange={(v) => updateSection("productivity", "taskControl", v)} 
            label="Контроль задач" 
          />
          <ScaleInput 
            value={data.productivity.completion} 
            onChange={(v) => updateSection("productivity", "completion", v)} 
            label="Чувство завершённости" 
          />
          <Toggle 
            value={data.productivity.mainTaskDone} 
            onChange={(v) => updateSection("productivity", "mainTaskDone", v)} 
            label="Главная задача выполнена" 
          />
          <Toggle 
            value={data.productivity.movedForward} 
            onChange={(v) => updateSection("productivity", "movedForward", v)} 
            label="День продвинул вперёд" 
          />
        </div>
      )
    },
    {
      title: "8) Работа / учёба",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.work.progress} 
            onChange={(v) => updateSection("work", "progress", v)} 
            label="Прогресс в работе" 
          />
          <ScaleInput 
            value={data.work.difficulty} 
            onChange={(v) => updateSection("work", "difficulty", v)} 
            label="Сложность задач" 
          />
          <ScaleInput 
            value={data.work.satisfaction} 
            onChange={(v) => updateSection("work", "satisfaction", v)} 
            label="Удовлетворение результатом" 
          />
          <Toggle 
            value={data.work.growth} 
            onChange={(v) => updateSection("work", "growth", v)} 
            label="Чувство роста" 
          />
        </div>
      )
    },
    {
      title: "9) Социальное",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.social.quality} 
            onChange={(v) => updateSection("social", "quality", v)} 
            label="Качество общения" 
          />
          <ScaleInput 
            value={data.social.support} 
            onChange={(v) => updateSection("social", "support", v)} 
            label="Чувство поддержки" 
          />
          <ScaleInput 
            value={data.social.loneliness} 
            onChange={(v) => updateSection("social", "loneliness", v)} 
            label="Одиночество" 
          />
          <ScaleInput 
            value={data.social.closeness} 
            onChange={(v) => updateSection("social", "closeness", v)} 
            label="Эмоц. близость" 
          />
          <Toggle 
            value={data.social.meaningfulContact} 
            onChange={(v) => updateSection("social", "meaningfulContact", v)} 
            label="Значимый контакт" 
          />
          <Toggle 
            value={data.social.conflict} 
            onChange={(v) => updateSection("social", "conflict", v)} 
            label="Конфликт" 
          />
        </div>
      )
    },
    {
      title: "10) Эмоции дня",
      content: (
        <div className="pt-2">
          <MultiSelect 
            items={EMOTIONS} 
            selected={data.emotions} 
            onToggle={toggleEmotion} 
          />
        </div>
      )
    },
    {
      title: "11) Привычки",
      content: (
        <div className="space-y-4">
          <Toggle 
            value={data.habits.physicalActivity} 
            onChange={(v) => updateSection("habits", "physicalActivity", v)} 
            label="Физ. активность" 
          />
          <Toggle 
            value={data.habits.walk} 
            onChange={(v) => updateSection("habits", "walk", v)} 
            label="Прогулка" 
          />
          <Toggle 
            value={data.habits.meditation} 
            onChange={(v) => updateSection("habits", "meditation", v)} 
            label="Медитация" 
          />
          <Toggle 
            value={data.habits.alcohol} 
            onChange={(v) => updateSection("habits", "alcohol", v)} 
            label="Алкоголь" 
          />
          <Toggle 
            value={data.habits.overeating} 
            onChange={(v) => updateSection("habits", "overeating", v)} 
            label="Переедание" 
          />
          <ScaleInput 
            value={data.habits.nutritionQuality} 
            onChange={(v) => updateSection("habits", "nutritionQuality", v)} 
            label="Качество питания" 
          />
          <ScaleInput 
            value={data.habits.selfCare} 
            onChange={(v) => updateSection("habits", "selfCare", v)} 
            label="Забота о себе" 
          />
          <NumberInput 
            value={data.habits.water} 
            onChange={(v) => updateSection("habits", "water", v)} 
            label="Стаканов воды" 
            min={0} 
            max={20} 
          />
          <NumberInput 
            value={data.habits.steps} 
            onChange={(v) => updateSection("habits", "steps", v)} 
            label="Шагов" 
            min={0} 
            max={50000} 
          />
          <NumberInput 
            value={data.habits.screenTime} 
            onChange={(v) => updateSection("habits", "screenTime", v)} 
            label="Экранное время" 
            min={0} 
            max={24} 
            unit="ч"
            testId="screen-time"
          />
        </div>
      )
    },
    {
      title: "12) Смысл и оценка дня",
      content: (
        <div className="space-y-4">
          <ScaleInput 
            value={data.meaning.satisfaction} 
            onChange={(v) => updateSection("meaning", "satisfaction", v)} 
            label="Удовлетворённость днём" 
          />
          <ScaleInput 
            value={data.meaning.ownership} 
            onChange={(v) => updateSection("meaning", "ownership", v)} 
            label="Ощущение владения днём" 
          />
          <ScaleInput 
            value={data.meaning.repeatDesire} 
            onChange={(v) => updateSection("meaning", "repeatDesire", v)} 
            label="Желание повторить день" 
          />
        </div>
      )
    },
    {
      title: "13) Рефлексия",
      content: (
        <div className="space-y-4">
          {[
            { key: "helpful", label: "Что помогло сегодня?", placeholder: "Что удалось сделать..." },
            { key: "draining", label: "Что забирало силы?", placeholder: "Утечки энергии..." },
            { key: "insight", label: "Инсайт дня", placeholder: "Главная мысль..." },
            { key: "changeIdea", label: "Что изменить завтра?", placeholder: "Идея..." }
          ].map((f) => (
            <div key={f.key} className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{f.label}</label>
              <textarea
                value={data.reflection[f.key]}
                onChange={(e) => updateSection("reflection", f.key, e.target.value)}
                placeholder={f.placeholder}
                className="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-xl focus:outline-none focus:border-primary transition-colors text-white placeholder:text-muted-foreground/30 text-sm min-h-[70px] resize-none"
              />
            </div>
          ))}
        </div>
      )
    }
  ];

  return (
    <Layout title="Тест дня">
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-4">
        <div className="space-y-8">
          <header>
            <h1 className="text-4xl font-display font-bold text-white">Тест дня</h1>
          </header>

          {sections.map((section, idx) => {
            const isExpanded = expandedSections[idx] !== false;
            return (
              <GlowCard key={idx} glow={SECTION_GLOWS[idx] || "gray"} glowPosition="90% 15%" className="p-4 space-y-4">
                <SectionHeader title={section.title} idx={idx} isExpanded={isExpanded} />
                {isExpanded && (
                  <div className="pl-1">
                    {section.content}
                  </div>
                )}
              </GlowCard>
            );
          })}

          <button
            onClick={handleSave}
            className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-8 transition-all relative"
            data-testid="button-save-checkin"
          >
            {saved ? (
              <>
                <Check className="w-6 h-6" /> Сохранено
              </>
            ) : (
              "Сохранить"
            )}
            {!isAuthed && (
              <span className="absolute -top-2 -right-2 bg-white/10 backdrop-blur-sm text-[9px] text-white/60 px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/10">
                <Lock className="w-2.5 h-2.5" /> Аккаунт
              </span>
            )}
          </button>
        </div>
      </div>
    </Layout>
  );
}
