import { useState } from "react";
import { Target, AlertCircle, Zap, ShieldCheck } from "lucide-react";

export default function QuickEvents() {
  const [lastEvent, setLastEvent] = useState(null);

  const addEvent = (event) => {
    const events = JSON.parse(localStorage.getItem("day_events") || "[]");
    events.push(event);
    localStorage.setItem("day_events", JSON.stringify(events));
    setLastEvent(event.kind);
    setTimeout(() => setLastEvent(null), 2000);
  };

  const buttons = [
    { kind: "focus", label: "Фокус", icon: Target, color: "text-primary" },
    { kind: "procrastination", label: "Прокрастинация", icon: AlertCircle, color: "text-yellow-500" },
    { kind: "stress", label: "Стресс", icon: Zap, color: "text-destructive" },
    { kind: "useful", label: "Полезное", icon: ShieldCheck, color: "text-emerald-400" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 mb-10">
      {buttons.map((btn) => (
        <button
          key={btn.kind}
          onClick={() => addEvent({ ts: Date.now(), kind: btn.kind })}
          className="flex flex-col items-center justify-center p-4 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 transition-all active:scale-95"
        >
          <btn.icon className={`w-6 h-6 mb-2 ${btn.color}`} />
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            {lastEvent === btn.kind ? "Записано!" : btn.label}
          </span>
        </button>
      ))}
    </div>
  );
}
