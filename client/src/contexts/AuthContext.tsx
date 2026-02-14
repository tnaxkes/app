import { createContext, useContext, useMemo, useRef, useState } from "react";
import { register as apiRegister } from "@/lib/authApi";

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
    </AuthContext.Provider>
  );
}
