import { useState, useMemo, useEffect } from "react";
import { Layout } from "@/components/Layout";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Moon,
  Brain,
  Activity,
  Target,
  Lightbulb,
  Calendar,
  Dumbbell,
  Flame,
  Zap,
  Heart,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import {
  getTodayISO,
  getCheckin,
  listCheckinsInRange,
} from "@/data/dataClient";

const PERIODS = [
  { id: "day", label: "День" },
  { id: "7days", label: "Неделя" },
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

const sphereSubMetrics = {
  productivity: [
    { key: "goalProgress", path: "productivity.goalProgress", label: "Прогресс по цели" },
    { key: "taskControl", path: "productivity.taskControl", label: "Контроль задач" },
    { key: "efficiency", path: "productivity.efficiency", label: "Эффективность" },
    { key: "startResistance", path: "procrastination.resistance", label: "Прокрастинация", invert: true },
  ],
  focus: [
    { key: "focusAbility", path: "focus.ability", label: "Способность к фокусу" },
    { key: "attention", path: "focus.attention", label: "Внимание" },
    { key: "depth", path: "focus.depth", label: "Глубина фокуса" },
    { key: "distraction", path: "focus.distraction", label: "Отвлечения", invert: true },
  ],
  sleep: [
    { key: "sleepQuality", path: "sleep.quality", label: "Качество сна" },
    { key: "morningRecovery", path: "sleep.recovery", label: "Восстановление" },
    { key: "sleepAmount", path: "sleep.hours", label: "Количество сна" },
  ],
  mental: [
    { key: "mood", path: "mental.mood", label: "Настроение" },
    { key: "calm", path: "mental.calm", label: "Спокойствие" },
    { key: "stress", path: "mental.stress", label: "Стресс", invert: true },
  ],
  body: [
    { key: "bodyFeeling", path: "physical.bodyFeeling", label: "Самочувствие" },
    { key: "activity", path: "physical.mobility", label: "Подвижность" },
  ],
};

const SPHERE_META = [
  { id: "productivity", label: "Продуктивность", icon: Target, color: "hsl(158, 64%, 52%)" },
  { id: "focus", label: "Фокус", icon: Zap, color: "hsl(217, 91%, 60%)" },
  { id: "sleep", label: "Сон", icon: Moon, color: "hsl(262, 83%, 58%)" },
  { id: "mental", label: "Ментальное", icon: Brain, color: "hsl(340, 82%, 52%)" },
  { id: "body", label: "Тело", icon: Heart, color: "hsl(25, 95%, 53%)" },
];

const isoShift = (iso, days) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
};

const formatDateShort = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
};

const formatWeekday = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", { weekday: "short" }).slice(0, 2).toUpperCase();
};

const formatDateFull = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", weekday: "long" });
};

function ScoreRing({ value, size = 120, stroke = 8, showLabel = true }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(value || 0, 0), 100) / 100;
  const offset = circ * (1 - pct);
  const getColor = (v) => {
    if (v >= 70) return "hsl(158, 64%, 52%)";
    if (v >= 45) return "hsl(158, 64%, 35%)";
    return "hsl(0, 63%, 45%)";
  };

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.04)"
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
      {showLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-3xl font-display font-bold text-white leading-none"
            data-testid="text-overall-value"
          >
            {value ?? "\u2014"}
          </span>
          <span className="text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5">
            из 100
          </span>
        </div>
      )}
    </div>
  );
}

function BarChart({ data, height = 140 }) {
  if (!data || data.length === 0) return null;

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const barWidth = Math.min(28, Math.max(8, (320 - data.length * 4) / data.length));

  return (
    <div data-testid="chart-bars">
      <div
        className="flex items-end justify-between gap-1 px-1"
        style={{ height: `${height}px` }}
      >
        {data.map((d, i) => {
          const h = Math.max(4, (d.value / maxVal) * (height - 28));
          const isGood = d.value >= 70;
          const isMid = d.value >= 45;
          return (
            <div
              key={i}
              className="flex flex-col items-center gap-1 flex-1"
              data-testid={`bar-${d.label}`}
            >
              <span className="text-[8px] font-bold text-muted-foreground">
                {d.value > 0 ? d.value : ""}
              </span>
              <div
                className={clsx(
                  "w-full rounded-md transition-all duration-500",
                  isGood
                    ? "bg-primary"
                    : isMid
                      ? "bg-primary/40"
                      : d.value > 0
                        ? "bg-red-400/50"
                        : "bg-white/[0.03]"
                )}
                style={{
                  height: `${d.value > 0 ? h : 4}px`,
                  maxWidth: `${barWidth}px`,
                  margin: "0 auto",
                }}
              />
              <span className="text-[8px] font-bold text-muted-foreground uppercase">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MiniLineChart({ data, color = "hsl(158, 64%, 52%)", height = 100 }) {
  if (!data || data.length < 2) return null;
  const W = 340;
  const H = height;
  const pad = 12;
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
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradientId})`} />
      <path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      {points.length > 0 && (
        <circle
          cx={lastP.x}
          cy={lastP.y}
          r="4"
          fill={color}
          stroke="rgba(0,0,0,0.3)"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

function SphereCard({ meta, value, delta, onClick }) {
  const Icon = meta.icon;
  const pct = Math.min(Math.max(value || 0, 0), 100);

  return (
    <button
      className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3 w-full text-left transition-all active:scale-[0.98]"
      data-testid={`card-sphere-${meta.id}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${meta.color}15` }}
          >
            <Icon className="w-3.5 h-3.5" style={{ color: meta.color }} />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground truncate">
            {meta.label}
          </span>
        </div>
        {delta !== null && delta !== 0 && (
          <span
            className={clsx(
              "text-[10px] font-bold flex items-center gap-0.5 shrink-0",
              delta > 0 ? "text-primary" : "text-red-400"
            )}
          >
            {delta > 0 ? (
              <ArrowUpRight className="w-3 h-3" />
            ) : (
              <ArrowDownRight className="w-3 h-3" />
            )}
            {delta > 0 ? "+" : ""}
            {delta}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="text-2xl font-display font-bold text-white leading-none">
          {value !== null ? value : "\u2014"}
        </span>
        <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden relative">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${pct}%`,
              backgroundColor: meta.color,
              opacity: pct >= 45 ? 1 : 0.6,
            }}
          />
          {value !== null && (
            <span
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[7px] font-bold text-white/70"
            >
              {pct}%
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function SphereDetailModal({ sphereId, checkins, prevCheckins, onClose }) {
  const meta = SPHERE_META.find((s) => s.id === sphereId);
  if (!meta) return null;

  const Icon = meta.icon;
  const subMetrics = sphereSubMetrics[sphereId] || [];
  const currentStats = sphereCalc(checkins);
  const prevStats = sphereCalc(prevCheckins);
  const value = currentStats?.[sphereId];
  const prevValue = prevStats?.[sphereId];
  const delta = value !== null && prevValue !== null ? value - prevValue : null;

  const subValues = subMetrics.map((m) => {
    const raw = avg(checkins.map((c) => {
      const v = gv(c.payload, m.key, m.path);
      if (v === null) return null;
      return m.invert ? 10 - v : v;
    }));
    return { ...m, value: raw !== null ? Math.round(raw * 10) : null };
  });

  const trendData = useMemo(() => {
    if (checkins.length < 2) return [];
    const sorted = [...checkins].sort((a, b) => a.dayISO.localeCompare(b.dayISO));
    return sorted.map((c) => {
      const vals = subMetrics.map((m) => {
        const v = gv(c.payload, m.key, m.path);
        if (v === null) return null;
        return m.invert ? 10 - v : v;
      });
      return { date: c.dayISO, value: to100(avg(vals)) ?? 0 };
    });
  }, [checkins, sphereId]);

  const dayByDay = useMemo(() => {
    return [...checkins]
      .sort((a, b) => b.dayISO.localeCompare(a.dayISO))
      .slice(0, 7)
      .map((c) => {
        const vals = subMetrics.map((m) => {
          const v = gv(c.payload, m.key, m.path);
          if (v === null) return null;
          return m.invert ? 10 - v : v;
        });
        return {
          date: c.dayISO,
          value: to100(avg(vals)) ?? 0,
        };
      });
  }, [checkins, sphereId]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-[420px] max-h-[85vh] overflow-y-auto rounded-t-3xl bg-[#0c0c0e] border-t border-white/10 p-5 pb-8 space-y-5 scrollbar-hide"
        onClick={(e) => e.stopPropagation()}
        data-testid={`modal-sphere-${sphereId}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${meta.color}20` }}
            >
              <Icon className="w-5 h-5" style={{ color: meta.color }} />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-white">{meta.label}</h2>
              <span className="text-xs text-muted-foreground">Детальная аналитика</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center"
            data-testid="button-close-sphere-modal"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <ScoreRing value={value} size={90} stroke={7} />
          <div className="flex-1 space-y-1">
            <div className="text-3xl font-display font-bold text-white">{value ?? "\u2014"}</div>
            <div
              className={clsx(
                "text-sm font-bold",
                (value || 0) >= 70 ? "text-primary" : (value || 0) >= 45 ? "text-muted-foreground" : "text-red-400"
              )}
            >
              {(value || 0) >= 70 ? "Отлично" : (value || 0) >= 45 ? "Норма" : "Нужно внимание"}
            </div>
            {delta !== null && delta !== 0 && (
              <div className="flex items-center gap-1">
                {delta > 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5 text-primary" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
                )}
                <span className={clsx("text-xs font-bold", delta > 0 ? "text-primary" : "text-red-400")}>
                  {delta > 0 ? "+" : ""}{delta} к прошлому периоду
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Показатели
          </h3>
          {subValues.map((sv) => (
            <div key={sv.key} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/70">{sv.label}</span>
                <span className="text-xs font-bold text-white">{sv.value ?? "\u2014"}</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${sv.value || 0}%`,
                    backgroundColor: meta.color,
                    opacity: (sv.value || 0) >= 45 ? 1 : 0.6,
                  }}
                />
                {sv.value !== null && (
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[7px] font-bold text-white/60">
                    {sv.value}%
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {trendData.length >= 2 && (
          <div className="space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Динамика
            </h3>
            <MiniLineChart data={trendData} color={meta.color} height={80} />
            <div className="flex justify-between text-[8px] text-muted-foreground font-mono px-1">
              <span>{formatDateShort(trendData[0]?.date)}</span>
              <span>{formatDateShort(trendData[trendData.length - 1]?.date)}</span>
            </div>
          </div>
        )}

        {dayByDay.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              По дням
            </h3>
            <div className="space-y-1.5">
              {dayByDay.map((d) => (
                <div key={d.date} className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground w-14 shrink-0 font-mono">
                    {formatDateShort(d.date)}
                  </span>
                  <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden relative">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${d.value}%`,
                        backgroundColor: meta.color,
                        opacity: d.value >= 45 ? 1 : 0.6,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-white w-7 text-right shrink-0">
                    {d.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, sub, color = "hsl(158, 64%, 52%)" }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5 space-y-2 flex-1 min-w-0">
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}12` }}
      >
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div>
        <span className="text-xl font-display font-bold text-white block leading-none">
          {value}
        </span>
        <span className="text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5 block">
          {label}
        </span>
      </div>
      {sub && (
        <span className="text-[9px] text-muted-foreground block">{sub}</span>
      )}
    </div>
  );
}

export default function Stats() {
  const todayISO = getTodayISO();
  const [period, setPeriod] = useState("7days");
  const [trendSphere, setTrendSphere] = useState("overall");
  const [expandedDay, setExpandedDay] = useState(null);
  const [selectedSphere, setSelectedSphere] = useState(null);

  const [workoutCount, setWorkoutCount] = useState(0);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("workouts");
      if (!stored) return;
      const workouts = JSON.parse(stored);
      const n = period === "day" ? 1 : period === "7days" ? 7 : period === "month" ? 30 : 365;
      const fromISO = isoShift(todayISO, -(n - 1));
      const filtered = workouts.filter((w) => w.date >= fromISO && w.date <= todayISO);
      setWorkoutCount(filtered.length);
    } catch {}
  }, [period, todayISO]);

  const { current, previous, currentStats, prevStats } = useMemo(() => {
    const n = period === "day" ? 1 : period === "7days" ? 7 : period === "month" ? 30 : 365;
    const curTo = todayISO;
    const curFrom = isoShift(todayISO, -(n - 1));
    const prevTo = isoShift(curFrom, -1);
    const prevFrom = isoShift(prevTo, -(n - 1));
    const cur = listCheckinsInRange(curFrom, curTo);
    const prev = listCheckinsInRange(prevFrom, prevTo);

    return {
      current: cur,
      previous: prev,
      currentStats: sphereCalc(cur),
      prevStats: sphereCalc(prev),
    };
  }, [period, todayISO]);

  const deltaVal = (curr, prev) => {
    if (curr === null || curr === undefined || prev === null || prev === undefined) return null;
    const d = curr - prev;
    return Number.isNaN(d) ? null : d;
  };

  const barData = useMemo(() => {
    if (!current || current.length === 0) return [];
    if (period === "day") return [];

    const n = period === "7days" ? 7 : period === "month" ? 30 : 365;

    if (period === "7days") {
      const days = [];
      for (let i = n - 1; i >= 0; i--) {
        const iso = isoShift(todayISO, -i);
        const entry = current.find((c) => c.dayISO === iso);
        const score = entry ? overallDay(entry.payload) : 0;
        days.push({ label: formatWeekday(iso), value: score || 0 });
      }
      return days;
    }

    if (period === "month") {
      const weeks = [];
      for (let w = 0; w < 4; w++) {
        const weekStart = isoShift(todayISO, -(27 - w * 7));
        const weekEnd = isoShift(weekStart, 6);
        const weekCheckins = current.filter(
          (c) => c.dayISO >= weekStart && c.dayISO <= weekEnd
        );
        const avgScore = weekCheckins.length > 0
          ? Math.round(avg(weekCheckins.map((c) => overallDay(c.payload)).filter(Boolean)))
          : 0;
        weeks.push({ label: `\u041D${w + 1}`, value: avgScore });
      }
      return weeks;
    }

    const months = [];
    for (let m = 11; m >= 0; m--) {
      const d = new Date(todayISO);
      d.setMonth(d.getMonth() - m);
      const mStr = d.toISOString().split("T")[0].slice(0, 7);
      const monthCheckins = current.filter((c) => c.dayISO.startsWith(mStr));
      const avgScore = monthCheckins.length > 0
        ? Math.round(avg(monthCheckins.map((c) => overallDay(c.payload)).filter(Boolean)))
        : 0;
      const label = d.toLocaleDateString("ru-RU", { month: "short" }).slice(0, 3);
      months.push({ label, value: avgScore });
    }
    return months;
  }, [current, period, todayISO]);

  const trendData = useMemo(() => {
    if (!current || current.length < 2) return [];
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
    const periodLabel = period === "day" ? "день" : period === "7days" ? "неделю" : period === "month" ? "месяц" : "год";

    const sleepD = deltaVal(currentStats.sleep, prevStats?.sleep);
    const mentalD = deltaVal(currentStats.mental, prevStats?.mental);
    const prodD = deltaVal(currentStats.productivity, prevStats?.productivity);
    const overallD = deltaVal(currentStats.overall, prevStats?.overall);
    const focusD = deltaVal(currentStats.focus, prevStats?.focus);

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
      res.push("Уровень стресса повышен \u2014 стоит добавить паузы.");
    }

    if (currentStats.sleep !== null && currentStats.sleep < 50) {
      res.push("Сон ниже нормы \u2014 влияет на все остальные сферы.");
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
    const overallD = deltaVal(currentStats.overall, prevStats?.overall);
    if (overallD !== null && overallD >= 5)
      return "Отличная динамика! Сохрани текущий ритм и режим.";
    return "Продолжай отмечать \u2014 данные станут точнее через несколько дней.";
  }, [currentStats, prevStats]);

  const history = useMemo(() => {
    if (!current || current.length === 0) return [];
    return [...current].sort((a, b) => b.dayISO.localeCompare(a.dayISO)).slice(0, 14);
  }, [current]);

  const overallDelta = deltaVal(currentStats?.overall, prevStats?.overall);

  const streak = useMemo(() => {
    let count = 0;
    let day = todayISO;
    while (true) {
      const c = getCheckin(day);
      if (!c) break;
      count++;
      day = isoShift(day, -1);
    }
    return count;
  }, [todayISO]);

  const TREND_TABS = [
    { id: "overall", label: "Общее" },
    { id: "productivity", label: "Продукт." },
    { id: "focus", label: "Фокус" },
    { id: "sleep", label: "Сон" },
    { id: "mental", label: "Ментал." },
    { id: "body", label: "Тело" },
  ];

  const noData = !currentStats;
  const isDay = period === "day";

  const dayCheckin = isDay ? current.find((c) => c.dayISO === todayISO) || current[0] || null : null;
  const dayPayload = dayCheckin?.payload;

  const getStatusText = (v) => {
    if (v >= 70) return "В ресурсе";
    if (v >= 45) return "Норма";
    return "Просадка";
  };

  const getStatusColor = (v) => {
    if (v >= 70) return "text-primary";
    if (v >= 45) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <Layout title="Аналитика" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-6 space-y-4">
        <header className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1
              className="text-2xl font-display font-bold text-white"
              data-testid="text-stats-title"
            >
              Аналитика
            </h1>
            <div className="flex items-center gap-1.5">
              {streak > 0 && (
                <div className="flex items-center gap-1 bg-primary/10 px-2.5 py-1 rounded-lg">
                  <Flame className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-bold text-primary" data-testid="text-streak">
                    {streak}
                  </span>
                </div>
              )}
            </div>
          </div>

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
        </header>

        {/* Summary Activity Cards */}
        <div className="flex gap-2.5" data-testid="summary-cards">
          <SummaryCard
            icon={Calendar}
            label="Чекины"
            value={current.length}
            sub={isDay ? formatDateFull(todayISO) : `из ${period === "7days" ? 7 : period === "month" ? 30 : 365} дней`}
            color="hsl(158, 64%, 52%)"
          />
          <SummaryCard
            icon={Dumbbell}
            label="Тренировки"
            value={workoutCount}
            color="hsl(217, 91%, 60%)"
          />
        </div>

        {/* Overall Index Card */}
        <div
          className="rounded-2xl border border-white/5 bg-white/[0.03] p-5"
          data-testid="card-overall"
        >
          {currentStats ? (
            <div className="flex items-center gap-5">
              <ScoreRing value={currentStats.overall} size={110} stroke={8} />
              <div className="flex-1 min-w-0 space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground block">
                  Общий индекс
                </span>
                <div
                  className={clsx(
                    "text-xl font-display font-bold",
                    getStatusColor(currentStats.overall)
                  )}
                  data-testid="text-overall-status"
                >
                  {getStatusText(currentStats.overall)}
                </div>
                {overallDelta !== null && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {overallDelta >= 0 ? (
                      <ArrowUpRight className="w-4 h-4 text-primary" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 text-red-400" />
                    )}
                    <span
                      className={clsx(
                        "text-base font-bold",
                        overallDelta >= 0 ? "text-primary" : "text-red-400"
                      )}
                      data-testid="text-overall-delta"
                    >
                      {overallDelta > 0 ? "+" : ""}
                      {overallDelta}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      к прошлому
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center space-y-2">
              <Activity className="w-8 h-8 text-muted-foreground/30 mx-auto" />
              <p className="text-muted-foreground text-sm">
                Нет данных за период
              </p>
              <p className="text-muted-foreground/60 text-xs">
                Заполните ежедневный чекин
              </p>
            </div>
          )}
        </div>

        {/* Day View: no check-in empty state */}
        {isDay && !dayPayload && (
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] py-10 text-center space-y-2">
            <Calendar className="w-8 h-8 text-muted-foreground/30 mx-auto" />
            <p className="text-muted-foreground text-sm">Чекин за сегодня не заполнен</p>
            <p className="text-muted-foreground/60 text-xs">Заполните чекин, чтобы увидеть аналитику дня</p>
          </div>
        )}

        {/* Day View: detailed sphere breakdown */}
        {isDay && dayPayload && currentStats && (
          <div className="space-y-3" data-testid="day-detail">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground px-1">
              Сегодня по сферам
            </h3>
            <div className="space-y-2">
              {SPHERE_META.map((s) => {
                const val = currentStats[s.id];
                const Icon = s.icon;
                const pct = Math.min(Math.max(val || 0, 0), 100);
                return (
                  <button
                    key={s.id}
                    className="rounded-xl border border-white/5 bg-white/[0.03] p-3 w-full text-left"
                    onClick={() => setSelectedSphere(s.id)}
                    data-testid={`day-sphere-${s.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${s.color}18` }}
                      >
                        <Icon className="w-4 h-4" style={{ color: s.color }} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{s.label}</span>
                          <span className="text-sm font-display font-bold text-white">{val ?? "\u2014"}</span>
                        </div>
                        <div className="h-2 bg-white/5 rounded-full overflow-hidden relative">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: s.color,
                              opacity: pct >= 45 ? 1 : 0.6,
                            }}
                          />
                          {val !== null && (
                            <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[7px] font-bold text-white/60">
                              {pct}%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Daily Activity Bar Chart */}
        {!isDay && barData.length > 0 && barData.some((d) => d.value > 0) && (
          <div
            className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3"
            data-testid="card-activity"
          >
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Активность по дням
            </h3>
            <BarChart data={barData} height={period === "year" ? 120 : 130} />
          </div>
        )}

        {/* Spheres Grid (non-day periods) */}
        {!isDay && currentStats && (
          <div className="space-y-2.5" data-testid="grid-spheres">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-1">
              Сферы
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              {SPHERE_META.map((s) => (
                <SphereCard
                  key={s.id}
                  meta={s}
                  value={currentStats[s.id]}
                  delta={deltaVal(currentStats[s.id], prevStats?.[s.id])}
                  onClick={() => setSelectedSphere(s.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Trend Chart */}
        {!isDay && trendData.length >= 2 && (
          <div
            className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 space-y-3"
            data-testid="card-trend"
          >
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Динамика
            </h3>

            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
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

            <MiniLineChart
              data={trendData}
              color={
                SPHERE_META.find((s) => s.id === trendSphere)?.color || "hsl(158, 64%, 52%)"
              }
            />

            <div className="flex justify-between text-[8px] text-muted-foreground font-mono px-1">
              <span>{formatDateShort(trendData[0]?.date)}</span>
              <span>{formatDateShort(trendData[trendData.length - 1]?.date)}</span>
            </div>
          </div>
        )}

        {/* Insights */}
        {insights.length > 0 && (
          <div
            className="rounded-2xl border border-primary/20 bg-primary/[0.06] p-5 space-y-4"
            data-testid="card-insights"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                <Lightbulb className="w-4.5 h-4.5 text-primary" />
              </div>
              <h3 className="text-sm font-display font-bold text-white uppercase tracking-wider">
                Выводы
              </h3>
            </div>
            <div className="space-y-3">
              {insights.map((text, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <p className="text-sm text-white/90 leading-relaxed font-medium">
                    {text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Advice */}
        {advice && (
          <div
            className="rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-primary/10 to-primary/[0.03] p-5"
            data-testid="card-advice"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <TrendingUp className="w-4.5 h-4.5 text-primary" />
              </div>
              <h3 className="text-sm font-display font-bold text-primary uppercase tracking-wider">
                Рекомендация
              </h3>
            </div>
            <p className="text-base text-white/90 leading-relaxed font-medium">
              {advice}
            </p>
          </div>
        )}

        {/* History */}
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
                const dayStats = isExpanded ? sphereCalc([entry]) : null;

                return (
                  <div key={entry.dayISO}>
                    <button
                      onClick={() =>
                        setExpandedDay(isExpanded ? null : entry.dayISO)
                      }
                      className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors"
                      data-testid={`history-day-${entry.dayISO}`}
                    >
                      <span className="text-[11px] text-muted-foreground w-16 shrink-0 font-mono">
                        {formatDateShort(entry.dayISO)}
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
                        {score ?? "\u2014"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      )}
                    </button>

                    {isExpanded && dayStats && (
                      <div className="px-4 pb-3 space-y-1.5">
                        {SPHERE_META.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center gap-2"
                          >
                            <span className="text-[9px] text-muted-foreground w-24 shrink-0 uppercase tracking-widest truncate">
                              {s.label}
                            </span>
                            <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden relative">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${dayStats[s.id] || 0}%`,
                                  backgroundColor: s.color,
                                  opacity: (dayStats[s.id] || 0) >= 45 ? 1 : 0.5,
                                }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-white w-6 text-right shrink-0">
                              {dayStats[s.id] !== null ? dayStats[s.id] : "\u2014"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Sphere Detail Modal */}
      {selectedSphere && (
        <SphereDetailModal
          sphereId={selectedSphere}
          checkins={current}
          prevCheckins={previous}
          onClose={() => setSelectedSphere(null)}
        />
      )}
    </Layout>
  );
}
