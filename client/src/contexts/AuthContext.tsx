import { createContext, useContext, useMemo, useRef, useState } from "react";
import { register as apiRegister } from "@/lib/authApi";
import { AnimatePresence, motion } from "framer-motion";
import { X, Mail, ArrowRight, Lock } from "lucide-react";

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
  const { closeAuthModal, finishAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setError("Введите корректный email");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await finishAuth(trimmed);
    } catch (err: any) {
      setError(err?.message || "Ошибка регистрации");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
      onClick={closeAuthModal}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 350 }}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#1a1a1e]/95 backdrop-blur-xl p-6 space-y-5 shadow-2xl"
        data-testid="modal-auth"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Lock className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-display font-bold text-white">Создать аккаунт</h2>
          </div>
          <button
            onClick={closeAuthModal}
            className="p-1 text-muted-foreground"
            data-testid="button-close-auth"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground">
          Для сохранения данных нужен аккаунт. Введите email.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input
              autoFocus
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white text-base focus:outline-none focus:border-primary/50 transition-colors"
              data-testid="input-auth-email"
            />
          </div>

          {error && (
            <p className="text-red-400 text-xs" data-testid="text-auth-error">{error}</p>
          )}

          <button
            type="submit"
            disabled={!email.trim() || loading}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-sm font-bold transition-all disabled:opacity-40 flex items-center justify-center gap-2"
            data-testid="button-auth-submit"
          >
            {loading ? "Подождите..." : (
              <>Продолжить <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </form>
      </motion.div>
    </motion.div>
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
      <AnimatePresence>
        {isAuthOpen && <AuthModal />}
      </AnimatePresence>
    </AuthContext.Provider>
  );
}
