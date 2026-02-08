import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { useState } from "react";
import { useUser } from "@/hooks/use-user";
import NotFound from "@/pages/not-found";
import Focus from "@/pages/Focus";
import Sport from "@/pages/Sport";
import Profile from "@/pages/Profile";
import Stats from "@/pages/Stats";
import CheckIn from "@/pages/CheckIn";
import GoalDetail from "@/pages/GoalDetail";
import { Layout } from "@/components/Layout";
import { ArrowRight, User } from "lucide-react";

function Registration({ onRegister }: { onRegister: (name: string) => void }) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onRegister(name.trim());
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-foreground">
      <div className="w-full max-w-[420px] space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-display font-bold text-white">Добро пожаловать</h1>
          <p className="text-muted-foreground">Как нам вас называть?</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <input
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ваше имя"
            className="input-minimal text-2xl text-center"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full btn-primary py-4 text-xl flex items-center justify-center gap-2 mt-8"
          >
            Начать <ArrowRight className="w-6 h-6" />
          </button>
        </form>
      </div>
    </div>
  );
}

function Router() {
  const { userName, registerUser } = useUser();
  const [location] = useLocation();

  if (!userName) {
    return <Registration onRegister={registerUser} />;
  }

  // Handle virtual profile tab
  if (location === "/profile") {
    return <Profile />;
  }

  return (
    <Switch>
      <Route path="/" component={Focus} />
      <Route path="/goal/:id" component={GoalDetail} />
      <Route path="/sport" component={Sport} />
      <Route path="/checkin" component={CheckIn} />
      <Route path="/stats" component={Stats} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Router />
    </QueryClientProvider>
  );
}

export default App;
