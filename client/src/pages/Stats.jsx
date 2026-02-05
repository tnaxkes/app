import { useState, useEffect, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { 
  Activity, 
  ChevronLeft, 
  ChevronRight, 
  ArrowUpRight, 
  ArrowDownRight,
  Info
} from "lucide-react";
import { clsx } from "clsx";
import { 
  getTodayISO, 
  getCheckin, 
  listCheckinsLastNDays, 
  listCheckinsInRange 
} from "@/data/dataClient";

const PERIODS = [
  { id: "day", label: "День" },
  { id: "7days", label: "7 дней" },
  { id: "month", label: "Месяц" },
  { id: "year", label: "Год" },
];

export default function Stats() {
  const todayISO = getTodayISO();
  const [period, setPeriod] = useState("7days");
  const [selectedDay, setSelectedDay] = useState(todayISO);

  // Helper functions
  const avg = (values) => {
    const valid = values.filter(v => v !== null && v !== undefined);
    if (valid.length === 0) return null;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
  };

  const to100 = (val) => val === null ? null : Math.round(val * 10);

  const calculateOverall = (payload) => {
    if (!payload) return null;
    const scores = payload.scores || payload;
    const energyVal = scores.energy || payload.energy?.day || payload.energy?.morning;
    const moodVal = scores.mood || payload.mental?.mood;
    const focusVal = scores.focus || payload.focus?.ability;
    const sleepVal = scores.sleep || payload.sleep?.quality;
    const stressVal = scores.stress || payload.mental?.stress || 5;
    const vals = [energyVal, moodVal, focusVal, sleepVal, (11 - stressVal)].filter(v => v !== undefined);
    const a = avg(vals);
    return a !== null ? Math.round(a * 10) : null;
  };

  const getVal = (p, oldKey, newPath) => {
    if (p?.scores?.[oldKey] !== undefined) return p.scores[oldKey];
    const keys = newPath.split(".");
    let val = p;
    for (const k of keys) { val = val?.[k]; }
    return val;
  };

  const calculateSpheres = (checkins) => {
    if (!checkins || checkins.length === 0) return null;

    const productivity = to100(avg(checkins.map(c => {
      const p = c.payload;
      return avg([
        getVal(p, "focusAbility", "focus.ability"),
        getVal(p, "goalProgress", "productivity.goalProgress"),
        getVal(p, "taskControl", "productivity.taskControl"),
        (11 - (getVal(p, "startResistance", "procrastination.resistance") || 5))
      ]);
    })));

    const study = to100(avg(checkins.map(c => {
      const p = c.payload;
      return avg([
        getVal(p, "workProgress", "work.progress"),
        (11 - (getVal(p, "taskDifficulty", "work.difficulty") || 5))
      ]);
    })));

    const body = to100(avg(checkins.map(c => {
      const p = c.payload;
      return avg([
        getVal(p, "bodyFeeling", "physical.bodyFeeling"),
        getVal(p, "bodyTension", "physical.tension"),
        (11 - (getVal(p, "painLevel", "physical.painLevel") || 1))
      ]);
    })));

    const mental = to100(avg(checkins.map(c => {
      const p = c.payload;
      return avg([
        getVal(p, "mood", "mental.mood"),
        getVal(p, "calm", "mental.calm"),
        (11 - (getVal(p, "anxiety", "mental.anxiety") || 5)),
        (11 - (getVal(p, "stress", "mental.stress") || 5))
      ]);
    })));

    const sleep = to100(avg(checkins.map(c => {
      const p = c.payload;
      return avg([
        getVal(p, "sleepQuality", "sleep.quality"),
        getVal(p, "morningRecovery", "sleep.recovery"),
        getVal(p, "sleepAmount", "sleep.hours")
      ]);
    })));

    const stress = to100(avg(checkins.map(c => {
      const p = c.payload;
      return (11 - (getVal(p, "stress", "mental.stress") || 5));
    })));

    const overall = Math.round(avg(checkins.map(c => calculateOverall(c.payload)).filter(v => v !== null)) || 0);

    return { productivity, study, body, mental, sleep, stress, overall };
  };

  const getPeriodData = () => {
    let current = [];
    let previous = [];

    if (period === "day") {
      const day = getCheckin(selectedDay);
      current = day ? [{ dayISO: selectedDay, payload: day }] : [];
      
      const prevDate = new Date(selectedDay);
      prevDate.setDate(prevDate.getDate() - 1);
      const prevISO = prevDate.toISOString().split("T")[0];
      const prevDay = getCheckin(prevISO);
      previous = prevDay ? [{ dayISO: prevISO, payload: prevDay }] : [];
    } else {
      const n = period === "7days" ? 7 : period === "month" ? 30 : 365;
      const all = listCheckinsLastNDays(n * 2);
      current = all.slice(0, n);
      previous = all.slice(n, n * 2);
    }

    return { current, previous };
  };

  const { current, previous } = getPeriodData();
  const currentStats = calculateSpheres(current);
  const prevStats = calculateSpheres(previous);

  const getDelta = (curr, prev) => {
    if (curr === null || prev === null || curr === 0 || prev === 0) return null;
    const d = curr - prev;
    return d > 0 ? `+${d}` : d;
  };

  const getStatus = (val) => {
    if (val >= 70) return { label: "ресурс", color: "text-primary" };
    if (val >= 45) return { label: "норма", color: "text-emerald-400" };
    return { label: "просадка", color: "text-destructive" };
  };

  const insights = useMemo(() => {
    if (!currentStats || current.length === 0) return [];
    const res = [];
    
    const avgSleep = avg(current.map(c => {
      const p = c.payload;
      return avg([getVal(p, "sleepQuality", "sleep.quality"), getVal(p, "morningRecovery", "sleep.recovery"), getVal(p, "sleepAmount", "sleep.hours")]);
    }));
    if (avgSleep !== null && avgSleep < 5.5) {
      res.push("Сон проседает: завтра упростить день и лечь раньше.");
    }

    const avgStress = avg(current.map(c => getVal(c.payload, "stress", "mental.stress")));
    const avgMental = avg(current.map(c => avg([getVal(c.payload, "mood", "mental.mood"), getVal(c.payload, "calm", "mental.calm")])));
    if ((avgMental !== null && avgMental < 5.5) || (avgStress !== null && avgStress >= 7)) {
      res.push("Стресс высокий: добавь паузы, прогулку или разгрузку.");
    }

    const avgProd = avg(current.map(c => getVal(c.payload, "focusAbility", "focus.ability")));
    const avgProc = avg(current.map(c => getVal(c.payload, "startResistance", "procrastination.resistance")));
    if (avgProd !== null && avgProd < 5.5 && avgProc !== null && avgProc >= 7) {
      res.push("Фокус падает: завтра 1 главная задача + 1 блок глубокого фокуса.");
    }

    const avgMood = avg(current.map(c => getVal(c.payload, "mood", "mental.mood")));
    const avgSocial = avg(current.map(c => getVal(c.payload, "socialQuality", "social.quality")));
    if (avgMood !== null && avgMood < 5.5 && avgSocial !== null && avgSocial < 5.5) {
      res.push("Настроение просело: запланируй контакт, прогулку или смену обстановки.");
    }

    if (currentStats.overall && prevStats?.overall && (currentStats.overall - prevStats.overall) >= 5) {
      res.push(`Прогресс за период: +${currentStats.overall - prevStats.overall} пунктов. Держишь ритм.`);
    }

    if (res.length === 0) res.push("Данные стабильны: держишь ровный ритм.");
    return res.slice(0, 4);
  }, [currentStats, current, prevStats]);

  const comparisonData = useMemo(() => {
    if (!currentStats || !prevStats) return null;
    
    const metrics = [
      { id: "overall", label: "Общее" },
      { id: "productivity", label: "Продуктивность" },
      { id: "study", label: "Учёба" },
      { id: "body", label: "Тело" },
      { id: "mental", label: "Ментальное" },
      { id: "sleep", label: "Сон" },
      { id: "stress", label: "Стресс (инверс)" },
    ];

    const deltas = metrics.map(m => {
      const curr = currentStats[m.id];
      const prev = prevStats[m.id];
      if (curr === null || prev === null) return null;
      const points = curr - prev;
      const percent = prev !== 0 ? Math.round((points / prev) * 100) : null;
      return { ...m, points, percent, curr, prev };
    }).filter(Boolean);

    const sorted = [...deltas].sort((a, b) => b.points - a.points);
    const topImprovements = sorted.filter(d => d.points > 0).slice(0, 3);
    const topDeclines = [...sorted].reverse().filter(d => d.points < 0).slice(0, 3);

    const summaries = deltas.filter(d => Math.abs(d.points) >= 3).slice(0, 5).map(d => {
      const sign = d.points > 0 ? "+" : "";
      const percText = d.percent !== null ? ` (${sign}${d.percent}%)` : "";
      return `${d.label}: ${sign}${d.points} пунктов${percText}`;
    });

    return { summaries, topImprovements, topDeclines };
  }, [currentStats, prevStats]);

  const changeDay = (delta) => {
    const d = new Date(selectedDay);
    d.setDate(d.getDate() + delta);
    const iso = d.toISOString().split("T")[0];
    if (iso <= todayISO) {
      setSelectedDay(iso);
    }
  };

  const formatDate = (iso) => {
    if (iso === todayISO) return "Сегодня";
    const d = new Date(iso);
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  };

  const trendPoints = useMemo(() => {
    if (period === "day") return [];
    const limit = period === "year" ? 60 : 30;
    return current.slice(0, limit).reverse();
  }, [current, period]);

  return (
    <Layout title="Статистика" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-6 space-y-6">
        {/* Header & Period Switch */}
        <header className="space-y-4">
          <h1 className="text-3xl font-display font-bold text-white">Статистика</h1>
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
            {PERIODS.map(p => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={clsx(
                  "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
                  period === p.id ? "bg-white/10 text-white shadow-sm" : "text-muted-foreground hover:text-white"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          
          {period === "day" && (
            <div className="flex items-center justify-between bg-white/5 p-2 rounded-xl border border-white/5">
              <button 
                onClick={() => changeDay(-1)}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-muted-foreground hover:text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs font-bold text-white uppercase tracking-widest">
                {formatDate(selectedDay)}
              </span>
              <button 
                onClick={() => changeDay(1)}
                disabled={selectedDay === todayISO}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-muted-foreground hover:text-white disabled:opacity-20"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </header>

        {/* Overall Card */}
        <div className="glass-panel p-8 rounded-3xl border border-white/5 bg-white/5 text-center relative overflow-hidden">
          {currentStats ? (
            <>
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-2">Общий индекс</span>
              <div className="text-7xl font-display font-bold text-white mb-2">{currentStats.overall}</div>
              <div className={clsx("text-sm font-bold uppercase tracking-widest", getStatus(currentStats.overall).color)}>
                {getStatus(currentStats.overall).label}
              </div>
              {getDelta(currentStats.overall, prevStats?.overall) && (
                <div className="mt-4 flex items-center justify-center gap-1 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  <span>Δ к прошлому:</span>
                  <span className={clsx(currentStats.overall >= (prevStats?.overall || 0) ? "text-primary" : "text-destructive")}>
                    {getDelta(currentStats.overall, prevStats?.overall)}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="py-8 space-y-4">
              <p className="text-muted-foreground text-sm">Нет данных за период</p>
              <button className="text-primary text-[10px] font-bold uppercase tracking-widest border border-primary/20 px-4 py-2 rounded-xl hover:bg-primary/5 transition-colors">
                Пройти тест дня
              </button>
            </div>
          )}
        </div>

        {/* Spheres Grid */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: "productivity", label: "Продуктивность" },
            { id: "study", label: "Учёба" },
            { id: "body", label: "Тело" },
            { id: "mental", label: "Ментальное" },
            { id: "overall", label: "Общее" },
          ].map(s => {
            const val = currentStats?.[s.id];
            const delta = getDelta(val, prevStats?.[s.id]);
            return (
              <div key={s.id} className="glass-panel p-5 rounded-2xl border border-white/5 bg-white/5">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">{s.label}</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-display font-bold text-white">{val || "—"}</span>
                  {delta && (
                    <span className={clsx("text-[10px] font-bold flex items-center", delta.toString().startsWith('+') ? "text-primary" : "text-destructive")}>
                      {delta}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Insights */}
        {insights.length > 0 && (
          <div className="glass-panel p-6 rounded-2xl border border-white/5 bg-white/5 space-y-4">
            <div className="flex items-center gap-2 text-primary">
              <Info className="w-4 h-4" />
              <h3 className="text-[10px] font-bold uppercase tracking-widest">Что следует</h3>
            </div>
            <div className="space-y-3">
              {insights.map((text, i) => (
                <p key={i} className="text-sm text-white leading-relaxed border-l-2 border-primary/20 pl-4">{text}</p>
              ))}
            </div>
          </div>
        )}

        {/* Comparison Block */}
        {period !== "day" && comparisonData && (
          <div className="glass-panel p-6 rounded-2xl border border-white/5 bg-white/5 space-y-6">
            <div className="flex items-center gap-2 text-emerald-400">
              <Activity className="w-4 h-4" />
              <h3 className="text-[10px] font-bold uppercase tracking-widest">Сравнение</h3>
            </div>
            
            {comparisonData.summaries.length > 0 ? (
              <div className="space-y-2">
                {comparisonData.summaries.map((text, i) => (
                  <p key={i} className="text-xs text-muted-foreground">{text}</p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Нет значимых изменений за период.</p>
            )}

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" /> Улучшилось
                </span>
                <div className="space-y-2">
                  {comparisonData.topImprovements.length > 0 ? comparisonData.topImprovements.map(d => (
                    <div key={d.id} className="flex flex-col">
                      <span className="text-xs text-white">{d.label}</span>
                      <span className="text-[10px] font-mono text-primary">+{d.points}</span>
                    </div>
                  )) : <span className="text-xs text-muted-foreground">—</span>}
                </div>
              </div>
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-destructive flex items-center gap-1">
                  <ArrowDownRight className="w-3 h-3" /> Просело
                </span>
                <div className="space-y-2">
                  {comparisonData.topDeclines.length > 0 ? comparisonData.topDeclines.map(d => (
                    <div key={d.id} className="flex flex-col">
                      <span className="text-xs text-white">{d.label}</span>
                      <span className="text-[10px] font-mono text-destructive">{d.points}</span>
                    </div>
                  )) : <span className="text-xs text-muted-foreground">—</span>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Trend Bar Chart */}
        {trendPoints.length > 0 && (
          <div className="glass-panel p-6 rounded-2xl border border-white/5 bg-white/5 space-y-6">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Тренд индекса</h3>
            <div className="space-y-2">
              {trendPoints.map((p, i) => {
                const score = calculateOverall(p.payload);
                const d = new Date(p.dayISO);
                const ruDate = d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
                return (
                  <div key={p.dayISO} className="flex items-center gap-3">
                    <span className="text-[8px] font-mono text-muted-foreground w-16 uppercase">
                      {ruDate}
                    </span>
                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className={clsx(
                          "h-full transition-all duration-500",
                          (score || 0) >= 70 ? "bg-primary" : (score || 0) >= 45 ? "bg-emerald-500" : "bg-destructive"
                        )}
                        style={{ width: `${score || 0}%` }}
                      />
                    </div>
                    <span className="text-[8px] font-bold text-white w-4 text-right">{score || 0}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
