import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { clsx } from "clsx";

export default function AuthModal() {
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
