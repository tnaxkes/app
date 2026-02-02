import { BottomNav } from "./BottomNav";
import { clsx } from "clsx";

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  showHeader?: boolean;
}

export function Layout({ children, title, showHeader = true }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col max-w-md mx-auto shadow-2xl shadow-black overflow-hidden relative border-x border-white/5">
      {showHeader && (
        <header className="px-6 py-8 pb-4">
          <h1 className="text-3xl font-bold tracking-tight text-white">{title}</h1>
        </header>
      )}
      
      <main className={clsx("flex-1 px-6 pb-24 overflow-y-auto no-scrollbar", !showHeader && "pt-6")}>
        {children}
      </main>
      
      <BottomNav />
    </div>
  );
}
