import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Moon,
  Brain,
  Activity,
  Target,
  Lightbulb,
  Calendar,
} from "lucide-react";
import { clsx } from "clsx";
import {
  getTodayISO,
  getCheckin,
  listCheckinsInRange,
} from "@/data/dataClient";

const PERIODS = [
  { id: "day", label: "День" },
  { id: "7days", label: "7 дней" },
  { id: "month", label: "Месяц" },
  { id: "year", label: "Год" },
];

const avg = (values) => {
  const valid = (values || []).filter(
    (v) => v !== null && v !== undefined && !Number.isNaN(v)
  );
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
};

const to100 = (v) => (v === null ? null : Math.round(v * 10));

const gv = (p, oldKey, newPath) => {
  if (p?.scores?.[oldKey] !== undefined) return p.scores[oldKey];
  const keys = newPath.split(".");
  let val = p;
  for (const k of keys) val = val?.[k];
  return val !== undefined ? val : null;
};

const overallDay = (p) => {
  if (!p) return null;
  const energy =
    gv(p, "energy", "energy.day") ?? gv(p, "energy", "energy.morning");
  const mood = gv(p, "mood", "mental.mood");
  const focus =
    gv(p, "focus", "focus.ability") ?? gv(p, "focusAbility", "focus.ability");
  const sleep =
    gv(p, "sleep", "sleep.quality") ?? gv(p, "sleepQuality", "sleep.quality");
  const stress = gv(p, "stress", "mental.stress") ?? 5;
  const vals = [energy, mood, focus, sleep, 10 - stress].filter(
    (v) => v !== null && v !== undefined
  );
  const a = avg(vals);
  return a !== null ? Math.round(a * 10) : null;
};

const calcSphere = (checkins, extractor) => {
  return to100(avg(checkins.map((c) => extractor(c.payload))));
};

const sphereCalc = (checkins) => {
  if (!checkins || checkins.length === 0) return null;

  const productivity = calcSphere(checkins, (p) =>
    avg([
      gv(p, "goalProgress", "productivity.goalProgress"),
      gv(p, "taskControl", "productivity.taskControl"),
      gv(p, "efficiency", "productivity.efficiency"),
      (() => {
        const r = gv(p, "startResistance", "procrastination.resistance");
        return r !== null ? 10 - r : null;
      })(),
    ])
  );

  const focus = calcSphere(checkins, (p) =>
    avg([
      gv(p, "focusAbility", "focus.ability"),
      gv(p, "attention", "focus.attention"),
      gv(p, "depth", "focus.depth"),
      (() => {
        const d = gv(p, "distraction", "focus.distraction");
        return d !== null ? 10 - d : null;
      })(),
    ])
  );

  const mental = calcSphere(checkins, (p) =>
    avg([
      gv(p, "mood", "mental.mood"),
      gv(p, "calm", "mental.calm"),
      (() => {
        const s = gv(p, "stress", "mental.stress");
        return s !== null ? 10 - s : null;
      })(),
    ])
  );

  const sleep = calcSphere(checkins, (p) =>
    avg([
      gv(p, "sleepQuality", "sleep.quality"),
      gv(p, "morningRecovery", "sleep.recovery"),
      gv(p, "sleepAmount", "sleep.hours"),
    ])
  );

  const body = calcSphere(checkins, (p) =>
    avg([
      gv(p, "bodyFeeling", "physical.bodyFeeling"),
      gv(p, "activity", "physical.mobility"),
    ])
  );

  const overall = Math.round(
    avg(
      checkins.map((c) => overallDay(c.payload)).filter((v) => v !== null)
    ) || 0
  );

  return { productivity, focus, mental, sleep, body, overall };
};

const SPHERE_META = [
  { id: "productivity", label: "Продуктивность", icon: Target },
  { id: "focus", label: "Фокус", icon: Activity },
  { id: "sleep", label: "Сон", icon: Moon },
  { id: "mental", label: "Ментальное", icon: Brain },
  { id: "body", label: "Физическое", icon: Activity },
  { id: "overall", label: "Общее", icon: TrendingUp },
];

const isoShift = (iso, days) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
};

const formatDateRu = (iso, todayISO) => {
  if (iso === todayISO) return "Сегодня";
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
};

const formatDateLong = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};

function MiniLineChart({ data, color = "hsl(158, 64%, 52%)", height = 120 }) {
  if (!data || data.length < 2) return null;
  const W = 320;
  const H = height;
  const pad = 16;
  const chartW = W - pad * 2;
  const chartH = H - pad * 2;
  const max = Math.max(...data.map((d) => d.value), 100);
  const min = Math.min(...data.map((d) => d.value), 0);
  const range = max - min || 1;

  const points = data.map((d, i) => ({
    x: pad + (i / (data.length - 1)) * chartW,
    y: pad + chartH - ((d.value - min) / range) * chartH,
  }));

  const pathD = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = points[i - 1];
      const cpx1 = prev.x + (p.x - prev.x) * 0.4;
      const cpx2 = prev.x + (p.x - prev.x) * 0.6;
      return `C ${cpx1} ${prev.y}, ${cpx2} ${p.y}, ${p.x} ${p.y}`;
    })
    .join(" ");

  const gradientId = `grad-${Math.random().toString(36).slice(2, 8)}`;
  const lastP = points[points.length - 1];
  const firstP = points[0];
  const areaD = `${pathD} L ${lastP.x} ${pad + chartH} L ${firstP.x} ${pad + chartH} Z`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      style={{ height: `${H}px` }}
      data-testid="chart-trend"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.5" />
          <stop offset="100%" stopColor={color} stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradientId})`} />
      <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3.5" fill={color} opacity={i === points.length - 1 ? 1 : 0.6} />
      ))}
    </svg>
  );
}

function ScoreRing({ value, size = 120, stroke = 8 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(value || 0, 0), 100) / 100;
  const offset = circ * (1 - pct);
  const getColor = (v) => {
    if (v >= 70) return "hsl(158, 64%, 52%)";
    if (v >= 45) return "hsl(158, 64%, 40%)";
    return "hsl(0, 63%, 45%)";
  };

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.05)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={getColor(value)}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.8s ease" }}
      />
    </svg>
  );
}

export default function Stats() {
  const todayISO = getTodayISO();
  const [period, setPeriod] = useState("7days");
  const [selectedDay, setSelectedDay] = useState(todayISO);
  const [trendSphere, setTrendSphere] = useState("overall");
  const [expandedDay, setExpandedDay] = useState(null);

  const { current, previous, currentStats, prevStats } = useMemo(() => {
    let cur = [];
    let prev = [];

    if (period === "day") {
      const d = getCheckin(selectedDay);
      cur = d ? [{ dayISO: selectedDay, payload: d }] : [];
      const yISO = isoShift(selectedDay, -1);
      const y = getCheckin(yISO);
      prev = y ? [{ dayISO: yISO, payload: y }] : [];
    } else {
      const n = period === "7days" ? 7 : period === "month" ? 30 : 365;
      const curTo = todayISO;
      const curFrom = isoShift(todayISO, -(n - 1));
      const prevTo = isoShift(curFrom, -1);
      const prevFrom = isoShift(prevTo, -(n - 1));
      cur = listCheckinsInRange(curFrom, curTo);
      prev = listCheckinsInRange(prevFrom, prevTo);
    }

    return {
      current: cur,
      previous: prev,
      currentStats: sphereCalc(cur),
      prevStats: sphereCalc(prev),
    };
  }, [period, selectedDay, todayISO]);

  const delta = (curr, prev) => {
    if (curr === null || curr === undefined || prev === null || prev === undefined) return null;
    const d = curr - prev;
    return Number.isNaN(d) ? null : d;
  };

  const getStatus = (val) => {
    if (val >= 70) return { label: "ресурс", color: "text-primary" };
    if (val >= 45) return { label: "норма", color: "text-muted-foreground" };
    return { label: "просадка", color: "text-red-400" };
  };

  const changeDay = (d) => {
    const next = isoShift(selectedDay, d);
    if (next <= todayISO) setSelectedDay(next);
  };

  const trendData = useMemo(() => {
    if (period === "day" || !current || current.length < 2) return [];
    const sorted = [...current].sort((a, b) => a.dayISO.localeCompare(b.dayISO));

    return sorted.map((c) => {
      const p = c.payload;
      let value = null;
      if (trendSphere === "overall") {
        value = overallDay(p);
      } else if (trendSphere === "productivity") {
        value = to100(avg([gv(p, "goalProgress", "productivity.goalProgress"), gv(p, "taskControl", "productivity.taskControl")]));
      } else if (trendSphere === "focus") {
        value = to100(avg([gv(p, "focusAbility", "focus.ability"), gv(p, "attention", "focus.attention")]));
      } else if (trendSphere === "mental") {
        value = to100(avg([gv(p, "mood", "mental.mood"), gv(p, "calm", "mental.calm")]));
      } else if (trendSphere === "sleep") {
        value = to100(avg([gv(p, "sleepQuality", "sleep.quality"), gv(p, "morningRecovery", "sleep.recovery")]));
      } else if (trendSphere === "body") {
        value = to100(avg([gv(p, "bodyFeeling", "physical.bodyFeeling"), gv(p, "activity", "physical.mobility")]));
      }
      return { date: c.dayISO, value: value ?? 0 };
    });
  }, [current, trendSphere, period]);

  const insights = useMemo(() => {
    if (!currentStats || current.length === 0) return [];
    const res = [];
    const periodLabel =
      period === "day" ? "день" : period === "7days" ? "неделю" : period === "month" ? "месяц" : "год";

    const sleepD = delta(currentStats.sleep, prevStats?.sleep);
    const mentalD = delta(currentStats.mental, prevStats?.mental);
    const prodD = delta(currentStats.productivity, prevStats?.productivity);
    const overallD = delta(currentStats.overall, prevStats?.overall);
    const focusD = delta(currentStats.focus, prevStats?.focus);

    if (overallD !== null && overallD >= 5) {
      res.push(`За ${periodLabel} общий индекс вырос на ${overallD} пунктов.`);
    } else if (overallD !== null && overallD <= -5) {
      res.push(`За ${periodLabel} общий индекс снизился на ${Math.abs(overallD)} пунктов.`);
    }

    if (sleepD !== null && sleepD >= 5 && mentalD !== null && mentalD >= 5) {
      res.push(`Улучшение сна коррелирует с ростом ментального состояния (+${mentalD}).`);
    }

    if (prodD !== null && prodD <= -5 && sleepD !== null && sleepD <= -5) {
      res.push("Просадка продуктивности связана с ухудшением сна.");
    }

    if (focusD !== null && focusD >= 5) {
      res.push(`Фокус улучшился на ${focusD} пунктов за ${periodLabel}.`);
    }

    const avgStress = avg(current.map((c) => gv(c.payload, "stress", "mental.stress")));
    if (avgStress !== null && avgStress >= 7) {
      res.push("Уровень стресса повышен — стоит добавить паузы и разгрузку.");
    }

    if (currentStats.sleep !== null && currentStats.sleep < 50) {
      res.push("Сон ниже нормы — это влияет на все остальные сферы.");
    }

    if (res.length === 0) res.push("Показатели стабильны. Держишь ровный ритм.");
    return res.slice(0, 4);
  }, [currentStats, prevStats, current, period]);

  const advice = useMemo(() => {
    if (!currentStats) return null;
    if (currentStats.sleep !== null && currentStats.sleep < 50)
      return "Ложись на 30 минут раньше и убери телефон за час до сна.";
    if (currentStats.mental !== null && currentStats.mental < 50)
      return "Добавь 10-минутную паузу между задачами для восстановления.";
    if (currentStats.focus !== null && currentStats.focus < 50)
      return "Попробуй одну сессию глубокого фокуса (25 мин без отвлечений).";
    if (currentStats.body !== null && currentStats.body < 50)
      return "Сделай хотя бы 15-минутную прогулку или лёгкую растяжку.";
    if (currentStats.productivity !== null && currentStats.productivity < 50)
      return "Выбери одну главную задачу на завтра и начни с неё.";
    const overallD = delta(currentStats.overall, prevStats?.overall);
    if (overallD !== null && overallD >= 5)
      return "Отличная динамика! Сохрани текущий ритм и режим.";
    return "Продолжай заполнять тесты — данные станут точнее через несколько дней.";
  }, [currentStats, prevStats]);

  const history = useMemo(() => {
    if (period === "day") return [];
    return [...current].sort((a, b) => b.dayISO.localeCompare(a.dayISO)).slice(0, 14);
  }, [current, period]);

  const overallDelta = delta(currentStats?.overall, prevStats?.overall);

  const TREND_TABS = [
    { id: "overall", label: "Общее" },
    { id: "productivity", label: "Продукт." },
    { id: "focus", label: "Фокус" },
    { id: "sleep", label: "Сон" },
    { id: "mental", label: "Ментал." },
    { id: "body", label: "Физич." },
  ];

  return (
    <Layout title="Статистика" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-6 space-y-4">
        {/* Header */}
        <header className="space-y-3">
          <h1
            className="text-3xl font-display font-bold text-white"
            data-testid="text-stats-title"
          >
            Статистика
          </h1>

          <div
            className="flex bg-white/[0.03] p-1 rounded-xl border border-white/5"
            data-testid="period-selector"
          >
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={clsx(
                  "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
                  period === p.id
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground"
                )}
                data-testid={`button-period-${p.id}`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {period === "day" && (
            <div className="flex items-center justify-between bg-white/[0.03] p-2 rounded-xl border border-white/5">
              <button
                onClick={() => changeDay(-1)}
                className="p-2 rounded-lg text-muted-foreground"
                data-testid="button-day-prev"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span
                className="text-xs font-bold text-white uppercase tracking-widest"
                data-testid="text-selected-day"
              >
                {formatDateRu(selectedDay, todayISO)}
              </span>
              <button
                onClick={() => changeDay(1)}
                disabled={selectedDay === todayISO}
                className="p-2 rounded-lg text-muted-foreground disabled:opacity-20"
                data-testid="button-day-next"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </header>

        {/* Card 1 — Overall Index with Ring */}
        <div
          className="rounded-2xl border border-white/5 bg-white/[0.03] p-6"
          data-testid="card-overall"
        >
          {currentStats ? (
            <div className="flex items-center gap-6">
              <div className="relative shrink-0">
                <ScoreRing value={currentStats.overall} size={100} stroke={7} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span
                    className="text-3xl font-display font-bold text-white"
                    data-testid="text-overall-value"
                  >
                    {currentStats.overall}
                  </span>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
                  Общий индекс
                </span>
                <div
                  className={clsx(
                    "text-sm font-bold uppercase tracking-widest mb-2",
                    getStatus(currentStats.overall).color
                  )}
                  data-testid="text-overall-status"
                >
                  {getStatus(currentStats.overall).label}
                </div>
                {overallDelta !== null && (
                  <div className="flex items-center gap-1">
                    {overallDelta >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5 text-primary" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
                    )}
                    <span
                      className={clsx(
                        "text-xs font-bold",
                        overallDelta >= 0 ? "text-primary" : "text-red-400"
                      )}
                      data-testid="text-overall-delta"
                    >
                      {overallDelta > 0 ? "+" : ""}
                      {overallDelta}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      к прошлому
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="text-muted-foreground text-sm">
                Нет данных за период
              </p>
            </div>
          )}
        </div>

        {/* Card 2 — Spheres Grid 2×3 */}
        {currentStats && (
          <div className="grid grid-cols-2 gap-2.5" data-testid="grid-spheres">
            {SPHERE_META.map((s) => {
              const val = currentStats[s.id];
              const dp = delta(val, prevStats?.[s.id]);
              const Icon = s.icon;
              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-2"
                  data-testid={`card-sphere-${s.id}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground truncate">
                      {s.label}
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-1">
                    <span className="text-2xl font-display font-bold text-white leading-none">
                      {val !== null ? val : "—"}
                    </span>
                    {dp !== null && dp !== 0 && (
                      <span
                        className={clsx(
                          "text-[10px] font-bold flex items-center gap-0.5 pb-0.5",
                          dp > 0 ? "text-primary" : "text-red-400"
                        )}
                      >
                        {dp > 0 ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3" />
                        )}
                        {dp > 0 ? "+" : ""}
                        {dp}
                      </span>
                    )}
                  </div>
                  {val !== null && (
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className={clsx(
                          "h-full rounded-full transition-all duration-700",
                          val >= 70 ? "bg-primary" : val >= 45 ? "bg-primary/50" : "bg-red-400/70"
                        )}
                        style={{ width: `${val}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Card 3 — Trend Chart */}
        {trendData.length >= 2 && (
          <div
            className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3"
            data-testid="card-trend"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Динамика
              </h3>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
              {TREND_TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTrendSphere(t.id)}
                  className={clsx(
                    "px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest whitespace-nowrap transition-all shrink-0",
                    trendSphere === t.id
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground bg-white/[0.03]"
                  )}
                  data-testid={`button-trend-${t.id}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <MiniLineChart data={trendData} />

            <div className="flex justify-between text-[8px] text-muted-foreground font-mono px-1">
              <span>{formatDateRu(trendData[0]?.date, todayISO)}</span>
              <span>{formatDateRu(trendData[trendData.length - 1]?.date, todayISO)}</span>
            </div>
          </div>
        )}

        {/* Card 4 — Insights */}
        {insights.length > 0 && (
          <div
            className="rounded-2xl border border-white/5 bg-white/[0.03] p-5 space-y-3"
            data-testid="card-insights"
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-primary" />
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Выводы
              </h3>
            </div>
            <div className="space-y-2.5">
              {insights.map((text, i) => (
                <div
                  key={i}
                  className="flex gap-3 items-start"
                >
                  <div className="w-1 h-1 rounded-full bg-primary mt-2 shrink-0" />
                  <p className="text-sm text-white/80 leading-relaxed">
                    {text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Card 5 — Advice */}
        {advice && (
          <div
            className="rounded-2xl border border-primary/20 bg-primary/[0.05] p-5"
            data-testid="card-advice"
          >
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-primary">
                Совет на завтра
              </h3>
            </div>
            <p className="text-sm text-white/90 leading-relaxed">
              {advice}
            </p>
          </div>
        )}

        {/* Card 6 — History */}
        {history.length > 0 && (
          <div
            className="rounded-2xl border border-white/5 bg-white/[0.03] overflow-hidden"
            data-testid="card-history"
          >
            <div className="flex items-center gap-2 p-4 pb-2">
              <Calendar className="w-4 h-4 text-primary" />
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                История
              </h3>
            </div>
            <div className="divide-y divide-white/5">
              {history.map((entry) => {
                const score = overallDay(entry.payload);
                const isExpanded = expandedDay === entry.dayISO;
                const dayStats = sphereCalc([entry]);

                return (
                  <div key={entry.dayISO}>
                    <button
                      onClick={() =>
                        setExpandedDay(isExpanded ? null : entry.dayISO)
                      }
                      className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors"
                      data-testid={`history-day-${entry.dayISO}`}
                    >
                      <span className="text-xs text-muted-foreground w-20 shrink-0 font-mono">
                        {formatDateLong(entry.dayISO)}
                      </span>
                      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={clsx(
                            "h-full rounded-full transition-all",
                            (score || 0) >= 70
                              ? "bg-primary"
                              : (score || 0) >= 45
                                ? "bg-primary/50"
                                : "bg-red-400/70"
                          )}
                          style={{ width: `${score || 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-white w-8 text-right shrink-0">
                        {score ?? "—"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                      )}
                    </button>

                    {isExpanded && dayStats && (
                      <div className="px-4 pb-3 grid grid-cols-3 gap-2">
                        {SPHERE_META.filter((s) => s.id !== "overall").map(
                          (s) => (
                            <div
                              key={s.id}
                              className="rounded-xl bg-white/[0.03] p-2.5 text-center"
                            >
                              <span className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
                                {s.label}
                              </span>
                              <span className="text-base font-display font-bold text-white">
                                {dayStats[s.id] !== null
                                  ? dayStats[s.id]
                                  : "—"}
                              </span>
                            </div>
                          )
                        )}
                      </div>
                    )}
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
