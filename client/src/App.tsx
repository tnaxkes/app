import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Focus from "@/pages/Focus";
import Sport from "@/pages/Sport";
import Profile from "@/pages/Profile";
import Stats from "@/pages/Stats";
import CheckIn from "@/pages/CheckIn";
import GoalDetail from "@/pages/GoalDetail";
import { AuthProvider } from "@/contexts/AuthContext";
import AuthModal from "@/components/AuthModal";

function Router() {
  const [location] = useLocation();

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
      <AuthProvider>
        <AuthModal />
        <Toaster />
        <Router />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
