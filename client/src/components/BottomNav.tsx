import { Link, useLocation } from "wouter";
import { Target, Dumbbell, ClipboardCheck, LayoutDashboard, User } from "lucide-react";
import { clsx } from "clsx";

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-t border-white/5 z-50 pb-safe">
      <div className="flex h-full max-w-md mx-auto">
        <Link href="/" className={clsx("nav-item", location === "/" && "active")}>
          <Target className="w-6 h-6" strokeWidth={1.5} />
          <span>Фокус</span>
        </Link>
        
        <Link href="/sport" className={clsx("nav-item", location === "/sport" && "active")}>
          <Dumbbell className="w-6 h-6" strokeWidth={1.5} />
          <span>Спорт</span>
        </Link>

        <Link href="/control?tab=test">
          <button className={clsx("nav-item w-full", location === "/control" && new URLSearchParams(window.location.search).get('tab') === 'test' && "active")}>
            <ClipboardCheck className="w-6 h-6" strokeWidth={1.5} />
            <span>Тест</span>
          </button>
        </Link>

        <Link href="/control?tab=stats">
          <button className={clsx("nav-item w-full", location === "/control" && (new URLSearchParams(window.location.search).get('tab') === 'stats' || !new URLSearchParams(window.location.search).get('tab')) && "active")}>
            <LayoutDashboard className="w-6 h-6" strokeWidth={1.5} />
            <span>Статистика</span>
          </button>
        </Link>
      </div>
    </nav>
  );
}
