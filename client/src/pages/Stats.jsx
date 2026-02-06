import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown,
  ChevronUp,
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
  const focus = gv(p, "focus", "focus.ability") ?? gv(p, "focusAbility", "focus.ability");
  const sleep = gv(p, "sleep", "sleep.quality") ?? gv(p, "sleepQuality", "sleep.quality");
  const stress = gv(p, "stress", "mental.stress") ?? 5;
  const vals = [energy, mood, focus, sleep, 10 - stress].filter(
    (v) => v !== null && v !== undefined
  );
  const a = avg(vals);
  return a !== null ? Math.round(a * 10) : null;
};

const sphereCalc = (checkins) => {
  if (!checkins || checkins.length === 0) return null;

  const productivity = to100(
    avg(
      checkins.map((c) => {
        const p = c.payload;
        return avg([
          gv(p, "focusAbility", "focus.ability"),
          gv(p, "goalProgress", "productivity.goalProgress"),
          gv(p, "taskControl", "productivity.taskControl"),
          (() => {
            const r = gv(p, "startResistance", "procrastination.resistance");
            return r !== null ? 10 - r : null;
          })(),
        ]);
      })
    )
  );

  const mental = to100(
    avg(
      checkins.map((c) => {
        const p = c.payload;
        return avg([
          gv(p, "mood", "mental.mood"),
          gv(p, "calm", "mental.calm"),
          (() => {
            const a = gv(p, "anxiety", "mental.anxiety");
            return a !== null ? 10 - a : null;
          })(),
          (() => {
            const s = gv(p, "stress", "mental.stress");
            return s !== null ? 10 - s : null;
          })(),
        ]);
      })
    )
  );

  const sleep = to100(
    avg(
      checkins.map((c) => {
        const p = c.payload;
        return avg([
          gv(p, "sleepQuality", "sleep.quality"),
          gv(p, "morningRecovery", "sleep.recovery"),
          gv(p, "sleepAmount", "sleep.hours"),
        ]);
      })
    )
  );

  const body = to100(
    avg(
      checkins.map((c) => {
        const p = c.payload;
        return avg([
          gv(p, "bodyFeeling", "physical.bodyFeeling"),
          gv(p, "activity", "physical.mobility"),
          (() => {
            const t = gv(p, "bodyTension", "physical.tension");
            return t !== null ? 10 - t : null;
          })(),
        ]);
      })
    )
  );

  const social = to100(
    avg(
      checkins.map((c) => {
        const p = c.payload;
        return avg([
          gv(p, "socialQuality", "social.quality"),
          gv(p, "supportFeeling", "social.support"),
          (() => {
            const l = gv(p, "loneliness", "social.loneliness");
            return l !== null ? 10 - l : null;
          })(),
        ]);
      })
    )
  );

  const overall = Math.round(
    avg(checkins.map((c) => overallDay(c.payload)).filter((v) => v !== null)) ||
      0
  );

  return { productivity, mental, sleep, body, social, overall };
};

export default function Stats() {
  const todayISO = getTodayISO();
  const [period, setPeriod] = useState("7days");
  const [selectedDay, setSelectedDay] = useState(todayISO);
  const [trendOpen, setTrendOpen] = useState(false);

  const isoShift = (iso, days) => {
    const d = new Date(iso);
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  };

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
      const n =
        period === "7days" ? 7 : period === "month" ? 30 : 365;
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
    if (curr === null || prev === null) return null;
    return curr - prev;
  };

  const deltaPct = (curr, prev) => {
    if (curr === null || prev === null || prev === 0) return null;
    return Math.round(((curr - prev) / prev) * 100);
  };

  const getStatus = (val) => {
    if (val >= 70) return { label: "ресурс", color: "text-primary" };
    if (val >= 45) return { label: "норма", color: "text-emerald-400" };
    return { label: "просадка", color: "text-destructive" };
  };

  const changeDay = (d) => {
    const next = isoShift(selectedDay, d);
    if (next <= todayISO) setSelectedDay(next);
  };

  const formatDate = (iso) => {
    if (iso === todayISO) return "Сегодня";
    return new Date(iso).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
    });
  };

  const SPHERE_META = [
    { id: "productivity", label: "Продуктивность" },
    { id: "mental", label: "Ментальное" },
    { id: "sleep", label: "Сон" },
    { id: "body", label: "Тело" },
    { id: "social", label: "Социальное" },
  ];

  const comparison = useMemo(() => {
    if (!currentStats || !prevStats) return null;
    const items = SPHERE_META.map((m) => {
      const c = currentStats[m.id];
      const p = prevStats[m.id];
      const dp = delta(c, p);
      const pct = deltaPct(c, p);
      return { ...m, curr: c, prev: p, dp, pct };
    }).filter((x) => x.dp !== null);

    const improved = items
      .filter((x) => x.dp > 0)
      .sort((a, b) => b.dp - a.dp)
      .slice(0, 3);
    const declined = items
      .filter((x) => x.dp < 0)
      .sort((a, b) => a.dp - b.dp)
      .slice(0, 3);

    return { improved, declined };
  }, [currentStats, prevStats]);

  const insights = useMemo(() => {
    if (!currentStats || current.length === 0) return [];
    const res = [];

    const sleepD = delta(currentStats.sleep, prevStats?.sleep);
    const mentalD = delta(currentStats.mental, prevStats?.mental);
    const prodD = delta(currentStats.productivity, prevStats?.productivity);
    const overallD = delta(currentStats.overall, prevStats?.overall);

    if (sleepD !== null && sleepD >= 5 && mentalD !== null && mentalD >= 5) {
      res.push(
        `Сон стал лучше, и ментальное состояние улучшилось на ${mentalD} пунктов.`
      );
    }

    if (prodD !== null && prodD <= -5 && sleepD !== null && sleepD <= -5) {
      res.push("Похоже, просадка продуктивности связана со сном.");
    }

    const avgStress = avg(
      current.map((c) => gv(c.payload, "stress", "mental.stress"))
    );
    if (
      (avgStress !== null && avgStress >= 7) ||
      (currentStats.mental !== null && currentStats.mental < 55)
    ) {
      res.push("Стресс/ментальное просели: разгрузи день и добавь паузы.");
    }

    if (overallD !== null && overallD >= 5) {
      res.push(
        `Прогресс за период: +${overallD} пунктов. Держишь ритм.`
      );
    }

    if (res.length === 0) res.push("Данные стабильны: держишь ровный ритм.");
    return res.slice(0, 4);
  }, [currentStats, prevStats, current]);

  const trendPoints = useMemo(() => {
    if (period === "day") return [];
    const limit = period === "7days" ? 7 : period === "month" ? 30 : 60;
    return current.slice(0, limit).reverse();
  }, [current, period]);

  const overallDelta = delta(currentStats?.overall, prevStats?.overall);
  const overallPct = deltaPct(currentStats?.overall, prevStats?.overall);

  return (
    <Layout title="Статистика" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 text-foreground pt-6 space-y-5">
        <header className="space-y-3">
          <h1
            className="text-3xl font-display font-bold text-white"
            data-testid="text-stats-title"
          >
            Статистика
          </h1>

          <div
            className="flex bg-white/5 p-1 rounded-xl border border-white/5"
            data-testid="period-selector"
          >
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={clsx(
                  "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-colors",
                  period === p.id
                    ? "bg-white/10 text-white"
                    : "text-muted-foreground"
                )}
                data-testid={`button-period-${p.id}`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {period === "day" && (
            <div className="flex items-center justify-between bg-white/5 p-2 rounded-xl border border-white/5">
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
                {formatDate(selectedDay)}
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

        {/* A) Overall Card */}
        <div
          className="rounded-2xl border border-white/5 bg-white/5 p-8 text-center"
          data-testid="card-overall"
        >
          {currentStats ? (
            <>
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-2">
                Общий индекс
              </span>
              <div
                className="text-7xl font-display font-bold text-white mb-2"
                data-testid="text-overall-value"
              >
                {currentStats.overall}
              </div>
              <div
                className={clsx(
                  "text-sm font-bold uppercase tracking-widest",
                  getStatus(currentStats.overall).color
                )}
                data-testid="text-overall-status"
              >
                {getStatus(currentStats.overall).label}
              </div>
              {overallDelta !== null && (
                <div className="mt-4 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  <span>{"Δ к прошлому периоду: "}</span>
                  <span
                    className={clsx(
                      overallDelta >= 0 ? "text-primary" : "text-destructive"
                    )}
                    data-testid="text-overall-delta"
                  >
                    {overallDelta > 0 ? "+" : ""}
                    {overallDelta}
                    {overallPct !== null && (
                      <> ({overallPct > 0 ? "+" : ""}{overallPct}%)</>
                    )}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="py-8">
              <p className="text-muted-foreground text-sm">
                Нет данных за период
              </p>
            </div>
          )}
        </div>

        {/* B) Spheres Grid */}
        {currentStats && (
          <div className="grid grid-cols-2 gap-3" data-testid="grid-spheres">
            {SPHERE_META.map((s) => {
              const val = currentStats[s.id];
              const dp = delta(val, prevStats?.[s.id]);
              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-white/5 bg-white/5 p-4"
                  data-testid={`card-sphere-${s.id}`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-1">
                    {s.label}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-display font-bold text-white">
                      {val !== null ? val : "—"}
                    </span>
                    {dp !== null && dp !== 0 && (
                      <span
                        className={clsx(
                          "text-[10px] font-bold flex items-center gap-0.5",
                          dp > 0
                            ? "text-muted-foreground"
                            : "text-muted-foreground"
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
                </div>
              );
            })}
          </div>
        )}

        {/* C) Comparison Card */}
        {comparison && (comparison.improved.length > 0 || comparison.declined.length > 0) && (
          <div
            className="rounded-2xl border border-white/5 bg-white/5 p-5 space-y-4"
            data-testid="card-comparison"
          >
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Изменения
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" /> Улучшилось
                </span>
                <div className="space-y-2">
                  {comparison.improved.length > 0 ? (
                    comparison.improved.map((d) => (
                      <div key={d.id} className="flex flex-col">
                        <span className="text-xs text-white">{d.label}</span>
                        <span className="text-[10px] font-mono text-primary">
                          +{d.dp}
                          {d.pct !== null && (
                            <span className="text-muted-foreground ml-1">
                              (+{d.pct}%)
                            </span>
                          )}
                        </span>
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-destructive flex items-center gap-1">
                  <ArrowDownRight className="w-3 h-3" /> Просело
                </span>
                <div className="space-y-2">
                  {comparison.declined.length > 0 ? (
                    comparison.declined.map((d) => (
                      <div key={d.id} className="flex flex-col">
                        <span className="text-xs text-white">{d.label}</span>
                        <span className="text-[10px] font-mono text-destructive">
                          {d.dp}
                          {d.pct !== null && (
                            <span className="text-muted-foreground ml-1">
                              ({d.pct}%)
                            </span>
                          )}
                        </span>
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* D) Insights Card */}
        {insights.length > 0 && (
          <div
            className="rounded-2xl border border-white/5 bg-white/5 p-5 space-y-3"
            data-testid="card-insights"
          >
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Что это значит
            </h3>
            <div className="space-y-2">
              {insights.map((text, i) => (
                <p
                  key={i}
                  className="text-sm text-white/80 leading-relaxed border-l-2 border-primary/20 pl-3"
                >
                  {text}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* E) Collapsible Trend */}
        {trendPoints.length > 0 && (
          <div
            className="rounded-2xl border border-white/5 bg-white/5"
            data-testid="card-trend"
          >
            <button
              onClick={() => setTrendOpen((v) => !v)}
              className="w-full flex items-center justify-between p-5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
              data-testid="button-toggle-trend"
            >
              <span>
                {trendOpen ? "Скрыть динамику" : "Показать динамику"}
              </span>
              {trendOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {trendOpen && (
              <div className="px-5 pb-5 space-y-1.5">
                {trendPoints.map((p) => {
                  const score = overallDay(p.payload);
                  const d = new Date(p.dayISO);
                  const ruDate = d.toLocaleDateString("ru-RU", {
                    day: "numeric",
                    month: "short",
                  });
                  return (
                    <div key={p.dayISO} className="flex items-center gap-3">
                      <span className="text-[8px] font-mono text-muted-foreground w-14 shrink-0">
                        {ruDate}
                      </span>
                      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={clsx(
                            "h-full rounded-full",
                            (score || 0) >= 70
                              ? "bg-primary"
                              : (score || 0) >= 45
                                ? "bg-emerald-500"
                                : "bg-destructive"
                          )}
                          style={{ width: `${score || 0}%` }}
                        />
                      </div>
                      <span className="text-[9px] font-bold text-white w-6 text-right shrink-0">
                        {score ?? "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
