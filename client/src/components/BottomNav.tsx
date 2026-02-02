import { Link, useLocation } from "wouter";
import { Target, Dumbbell, ClipboardCheck, LayoutDashboard, User } from "lucide-react";
import { clsx } from "clsx";

export function BottomNav() {
  const [location] = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-t border-white/5 z-50 pb-safe">
      <div className="flex h-full max-w-md mx-auto">
        <Link href="/" className={clsx("nav-item flex-1", location === "/" && "active")}>
          <Target className="w-6 h-6" strokeWidth={1.5} />
          <span>Фокус</span>
        </Link>
        
        <Link href="/sport" className={clsx("nav-item flex-1", location === "/sport" && "active")}>
          <Dumbbell className="w-6 h-6" strokeWidth={1.5} />
          <span>Спорт</span>
        </Link>

        <Link href="/checkin" className={clsx("nav-item flex-1", location === "/checkin" && "active")}>
          <ClipboardCheck className="w-6 h-6" strokeWidth={1.5} />
          <span>Тест</span>
        </Link>

        <Link href="/stats" className={clsx("nav-item flex-1", location === "/stats" && "active")}>
          <LayoutDashboard className="w-6 h-6" strokeWidth={1.5} />
          <span>Статистика</span>
        </Link>

        <Link href="/profile" className={clsx("nav-item flex-1", location === "/profile" && "active")}>
          <User className="w-6 h-6" strokeWidth={1.5} />
          <span>Профиль</span>
        </Link>
      </div>
    </nav>
  );
}
