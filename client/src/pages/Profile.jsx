import { useState } from "react";
import { Layout } from "@/components/Layout";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  User,
  Crown,
  Bell,
  MessageCircle,
  X,
  Lock,
} from "lucide-react";
import { clsx } from "clsx";
import { GlowCard } from "@/components/GlowCard";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";

function MenuItem({ icon: Icon, iconBg, iconColor, label, right, onClick, testId }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 px-4 py-4 transition-all text-left"
      data-testid={testId}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: iconBg }}
      >
        <Icon className="w-5 h-5" style={{ color: iconColor }} />
      </div>
      <span className="flex-1 text-[15px] font-semibold text-white">{label}</span>
      {right && (
        <span className="text-sm text-muted-foreground mr-1">{right}</span>
      )}
      <ChevronRight className="w-5 h-5 text-muted-foreground/40 shrink-0" />
    </button>
  );
}

function ProfileEditModal({ onClose }) {
  const stored = localStorage.getItem("user_profile");
  const profile = stored ? JSON.parse(stored) : {};
  const [name, setName] = useState(profile.name || "");
  const { requireAuth, isAuthed } = useAuth();

  const handleSave = () => {
    requireAuth(() => {
      const updated = { ...profile, name: name.trim() };
      localStorage.setItem("user_profile", JSON.stringify(updated));
      onClose();
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#1a1a1e] p-6 space-y-5"
        data-testid="modal-profile-edit"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-bold text-white">Профиль</h2>
          <button onClick={onClose} className="p-1 text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Имя
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-base focus:outline-none focus:border-primary/50 transition-colors"
            data-testid="input-profile-name"
          />
        </div>
        <button
          onClick={handleSave}
          disabled={!name.trim()}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-sm font-bold transition-all disabled:opacity-40 relative"
          data-testid="button-save-profile"
        >
          Сохранить
          {!isAuthed && (
            <span className="absolute -top-2 -right-2 bg-white/10 backdrop-blur-sm text-[9px] text-white/60 px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/10">
              <Lock className="w-2.5 h-2.5" /> Аккаунт
            </span>
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}

function InfoModal({ title, content, onClose, testId }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[80vh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-[#0c0c0e] p-6 pb-10 space-y-4"
        data-testid={testId}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-bold text-white">{title}</h2>
          <button onClick={onClose} className="p-1 text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="text-sm text-white/70 leading-relaxed whitespace-pre-line">
          {content}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Profile() {
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showModal, setShowModal] = useState(null);

  const userAgreementText = `Настоящее Пользовательское соглашение определяет условия использования приложения.

1. Приложение предназначено для личного использования в целях отслеживания продуктивности и самочувствия.

2. Все данные хранятся локально на вашем устройстве. Мы не собираем и не передаём персональные данные третьим лицам.

3. Пользователь несёт ответственность за сохранность данных на своём устройстве.

4. Приложение предоставляется «как есть» без каких-либо гарантий.

5. Мы оставляем за собой право обновлять условия соглашения.`;

  const privacyPolicyText = `Политика конфиденциальности описывает, как мы обрабатываем ваши данные.

1. Хранение данных: все данные приложения хранятся исключительно в локальном хранилище вашего браузера (localStorage).

2. Сбор данных: приложение не отправляет данные на внешние серверы и не использует аналитику.

3. Cookies: приложение не использует cookies для отслеживания.

4. Безопасность: данные защищены стандартными механизмами безопасности браузера.

5. Удаление данных: вы можете удалить все данные, очистив хранилище браузера.`;

  return (
    <Layout title="Профиль" showHeader={false}>
      <div className="max-w-[420px] mx-auto px-4 pb-24 pt-6">

        <header className="flex items-center gap-4 mb-8">
          <Link href="/">
            <button
              className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground transition-all"
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </Link>
          <h1 className="text-3xl font-display font-bold text-white">Профиль</h1>
        </header>

        <div className="space-y-6">

          <div>
            <h2 className="text-sm font-bold text-white mb-3 px-1">Основные настройки</h2>
            <GlowCard glow="blue" glowPosition="90% 30%" className="divide-y divide-white/5">
              <MenuItem
                icon={User}
                iconBg="hsl(217, 91%, 60%, 0.2)"
                iconColor="hsl(217, 91%, 60%)"
                label="Профиль"
                onClick={() => setShowProfileEdit(true)}
                testId="menu-profile"
              />
              <MenuItem
                icon={Crown}
                iconBg="hsl(262, 83%, 58%, 0.2)"
                iconColor="hsl(262, 83%, 58%)"
                label="Подписка"
                right="Неактивна"
                testId="menu-subscription"
              />
              <MenuItem
                icon={Bell}
                iconBg="hsl(0, 84%, 60%, 0.2)"
                iconColor="hsl(0, 84%, 60%)"
                label="Уведомления"
                testId="menu-notifications"
              />
              <MenuItem
                icon={MessageCircle}
                iconBg="hsl(35, 92%, 50%, 0.2)"
                iconColor="hsl(35, 92%, 50%)"
                label="Обратиться в поддержку"
                testId="menu-support"
              />
            </GlowCard>
          </div>

          <div className="space-y-1 px-1">
            <button
              onClick={() => setShowModal("agreement")}
              className="text-sm font-medium text-blue-400 py-2 transition-all text-left"
              data-testid="link-agreement"
            >
              Пользовательское соглашение
            </button>
            <button
              onClick={() => setShowModal("privacy")}
              className="text-sm font-medium text-blue-400 py-2 transition-all text-left block"
              data-testid="link-privacy"
            >
              Политика конфиденциальности
            </button>
          </div>

        </div>
      </div>

      <AnimatePresence>
        {showProfileEdit && (
          <ProfileEditModal onClose={() => setShowProfileEdit(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showModal === "agreement" && (
          <InfoModal
            title="Пользовательское соглашение"
            content={userAgreementText}
            onClose={() => setShowModal(null)}
            testId="modal-agreement"
          />
        )}
        {showModal === "privacy" && (
          <InfoModal
            title="Политика конфиденциальности"
            content={privacyPolicyText}
            onClose={() => setShowModal(null)}
            testId="modal-privacy"
          />
        )}
      </AnimatePresence>
    </Layout>
  );
}
