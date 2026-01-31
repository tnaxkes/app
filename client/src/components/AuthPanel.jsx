import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";

export default function AuthPanel() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignUp = async () => {
    setError(null);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
  };

  const handleSignIn = async () => {
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
  };

  const handleSignOut = async () => {
    setError(null);
    const { error } = await supabase.auth.signOut();
    if (error) setError(error.message);
  };

  return (
    <div className="p-4 glass-panel rounded-2xl border border-white/5 bg-white/5 space-y-4 mb-4">
      <div className="text-sm font-bold uppercase tracking-widest text-primary">
        Статус: {user ? user.email : "не вошёл"}
      </div>

      {error && (
        <div className="text-xs text-destructive bg-destructive/10 p-2 rounded-lg">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2 text-white outline-none focus:border-primary/50 transition-colors"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2 text-white outline-none focus:border-primary/50 transition-colors"
        />
      </div>

      <div className="flex gap-2 flex-wrap">
        <button
          onClick={handleSignUp}
          className="flex-1 px-4 py-2 bg-white/10 text-white text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-white/20 transition-colors"
        >
          Регистрация
        </button>
        <button
          onClick={handleSignIn}
          className="flex-1 px-4 py-2 bg-primary text-black text-xs font-bold uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity"
        >
          Войти
        </button>
        <button
          onClick={handleSignOut}
          className="px-4 py-2 border border-white/10 text-muted-foreground text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-white/5 transition-colors"
        >
          Выйти
        </button>
      </div>
    </div>
  );
}
