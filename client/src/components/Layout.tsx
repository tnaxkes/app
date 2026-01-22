import { BottomNav } from "./BottomNav";

interface LayoutProps {
  children: React.ReactNode;
  title: string;
}

export function Layout({ children, title }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col max-w-md mx-auto shadow-2xl shadow-black overflow-hidden relative border-x border-white/5">
      <header className="px-6 py-8 pb-4">
        <h1 className="text-3xl font-bold tracking-tight text-white">{title}</h1>
      </header>
      
      <main className="flex-1 px-6 pb-24 overflow-y-auto no-scrollbar">
        {children}
      </main>
      
      <BottomNav />
    </div>
  );
}
