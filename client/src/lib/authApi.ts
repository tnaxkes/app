const API_BASE = "https://long-snow-a347.izhgrish.workers.dev";
const AUTH_EMAIL_KEY = "auth_email";
const AUTH_USER_ID_KEY = "auth_user_id";

export function getStoredAuth(): { email: string; userId?: string } | null {
  const email = localStorage.getItem(AUTH_EMAIL_KEY);
  if (!email) return null;
  const userId = localStorage.getItem(AUTH_USER_ID_KEY) || undefined;
  return { email, userId };
}

export function clearStoredAuth() {
  localStorage.removeItem(AUTH_EMAIL_KEY);
  localStorage.removeItem(AUTH_USER_ID_KEY);
}

export async function register(email: string): Promise<{ success: boolean; userId?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return { success: false, error: data.error || "Ошибка регистрации" };
    }

    localStorage.setItem(AUTH_EMAIL_KEY, email);
    if (data.userId) {
      localStorage.setItem(AUTH_USER_ID_KEY, data.userId);
    }
    return { success: true, userId: data.userId };
  } catch {
    localStorage.setItem(AUTH_EMAIL_KEY, email);
    return { success: true };
  }
}
