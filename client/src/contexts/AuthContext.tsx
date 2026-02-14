import { createContext, useContext, useMemo, useRef, useState } from "react";
import { register as apiRegister } from "@/lib/authApi";
import { clsx } from "clsx";

interface AuthContextValue {
  isAuthed: boolean;
  authEmail: string;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  requireAuth: (fn: () => void) => void;
  finishAuth: (email: string) => Promise<void>;
  logout: () => void;
  isAuthOpen: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}

function AuthModal() {
  const { isAuthOpen, closeAuthModal, finishAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  if (!isAuthOpen) return null;

  const onSubmit = async () => {
    try {
      setErr("");
      setLoading(true);
      await finishAuth(email);
      setEmail("");
    } catch (e: any) {
      setErr(e?.message || "Ошибка");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[999]">
      <button
        aria-label="close"
        onClick={closeAuthModal}
        className="absolute inset-0 bg-black/60"
        data-testid="button-close-auth-overlay"
      />
      <div className="absolute left-1/2 top-1/2 w-[92%] max-w-[420px] -translate-x-1/2 -translate-y-1/2">
        <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-5 shadow-2xl" data-testid="modal-auth">
          <div className="text-white text-xl font-bold">Сохранить прогресс</div>
          <div className="text-white/60 text-sm mt-1">
            Аккаунт нужен, чтобы хранить данные и считать аналитику.
          </div>

          <div className="mt-4 space-y-2">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-2xl bg-black/30 border border-white/10 px-4 py-3 text-white outline-none"
              data-testid="input-auth-email"
            />
            {err && <div className="text-red-400 text-sm" data-testid="text-auth-error">{err}</div>}
          </div>

          <button
            onClick={onSubmit}
            disabled={loading}
            className={clsx(
              "mt-4 w-full rounded-2xl py-3 font-bold",
              "bg-emerald-400/90 text-black hover:bg-emerald-400 transition",
              loading && "opacity-60"
            )}
            data-testid="button-auth-submit"
          >
            {loading ? "..." : "Продолжить"}
          </button>

          <button
            onClick={closeAuthModal}
            className="mt-3 w-full text-white/60 text-sm hover:text-white"
            data-testid="button-close-auth"
          >
            Позже
          </button>
        </div>
      </div>
    </div>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authEmail, setAuthEmail] = useState(() => localStorage.getItem("auth_email") || "");
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const isAuthed = !!authEmail;

  const openAuthModal = () => setIsAuthOpen(true);
  const closeAuthModal = () => {
    setIsAuthOpen(false);
    pendingActionRef.current = null;
  };

  const requireAuth = (fn: () => void) => {
    if (isAuthed) return fn();
    pendingActionRef.current = fn;
    openAuthModal();
  };

  const finishAuth = async (email: string) => {
    const clean = (email || "").trim().toLowerCase();
    if (!clean) throw new Error("Введите email");

    await apiRegister(clean);

    localStorage.setItem("auth_email", clean);
    setAuthEmail(clean);
    setIsAuthOpen(false);

    const act = pendingActionRef.current;
    pendingActionRef.current = null;
    act?.();
  };

  const logout = () => {
    localStorage.removeItem("auth_email");
    setAuthEmail("");
  };

  const value = useMemo(
    () => ({ isAuthed, authEmail, openAuthModal, closeAuthModal, requireAuth, finishAuth, logout, isAuthOpen }),
    [isAuthed, authEmail, isAuthOpen]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal />
    </AuthContext.Provider>
  );
}
