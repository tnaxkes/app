export const getTodayISO = () => new Date().toISOString().split("T")[0];

export const loadCheckins = () => {
  try {
    const data = localStorage.getItem("checkins");
    if (!data) return {};
    const parsed = JSON.parse(data);
    if (typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid format");
    return parsed;
  } catch (e) {
    localStorage.setItem("checkins", "{}");
    return {};
  }
};

export const saveCheckin = (dayISO, payload) => {
  const checkins = loadCheckins();
  checkins[dayISO] = payload;
  localStorage.setItem("checkins", JSON.stringify(checkins));
};

export const getCheckin = (dayISO) => {
  const checkins = loadCheckins();
  return checkins[dayISO] || null;
};

export const listCheckinsLastNDays = (n) => {
  const checkins = loadCheckins();
  return Object.entries(checkins)
    .map(([dayISO, payload]) => ({ dayISO, payload }))
    .sort((a, b) => b.dayISO.localeCompare(a.dayISO))
    .slice(0, n);
};

export const listCheckinsInRange = (fromISO, toISO) => {
  const checkins = loadCheckins();
  return Object.entries(checkins)
    .filter(([dayISO]) => dayISO >= fromISO && dayISO <= toISO)
    .map(([dayISO, payload]) => ({ dayISO, payload }))
    .sort((a, b) => b.dayISO.localeCompare(a.dayISO));
};

export const loadEvents = () => {
  try {
    const data = localStorage.getItem("day_events");
    if (!data) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) throw new Error("Invalid format");
    return parsed;
  } catch (e) {
    localStorage.setItem("day_events", "[]");
    return [];
  }
};

export const addEvent = (event) => {
  const events = loadEvents();
  events.push({ ...event, ts: event.ts || Date.now() });
  localStorage.setItem("day_events", JSON.stringify(events));
};

export const listEventsLastNDays = (n) => {
  const events = loadEvents();
  const threshold = Date.now() - n * 24 * 60 * 60 * 1000;
  return events.filter(e => e.ts >= threshold).sort((a, b) => b.ts - a.ts);
};

export const listEventsInRange = (fromTs, toTs) => {
  const events = loadEvents();
  return events.filter(e => e.ts >= fromTs && e.ts <= toTs).sort((a, b) => b.ts - a.ts);
};

// === DAILY GOALS ===
// daily_goals["YYYY-MM-DD"] = { main: { text, progressPercent }, secondary: { text, progressPercent } }

export const loadDailyGoals = () => {
  try {
    const data = localStorage.getItem("daily_goals");
    if (!data) return {};
    const parsed = JSON.parse(data);
    if (typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid");
    return parsed;
  } catch {
    localStorage.setItem("daily_goals", "{}");
    return {};
  }
};

export const getDailyGoals = (dayISO) => {
  const all = loadDailyGoals();
  return all[dayISO] || null;
};

export const saveDailyGoals = (dayISO, goals) => {
  const all = loadDailyGoals();
  all[dayISO] = goals;
  localStorage.setItem("daily_goals", JSON.stringify(all));
};

// === FOCUS SESSIONS ===
// Array of { id, date, start, end, durationMin, goalType, progressDeltaPercent }

export const loadFocusSessions = () => {
  try {
    const data = localStorage.getItem("focus_sessions");
    if (!data) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) throw new Error("Invalid");
    return parsed;
  } catch {
    localStorage.setItem("focus_sessions", "[]");
    return [];
  }
};

export const saveFocusSession = (session) => {
  const sessions = loadFocusSessions();
  sessions.push(session);
  localStorage.setItem("focus_sessions", JSON.stringify(sessions));
};

export const getFocusSessionsForDay = (dayISO) => {
  return loadFocusSessions().filter(s => s.date === dayISO);
};

// === LONG-TERM GOALS ===
// Array of { id, text, progressPercent, createdAt }

export const loadLongTermGoals = () => {
  try {
    const data = localStorage.getItem("long_term_goals");
    if (!data) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) throw new Error("Invalid");
    return parsed;
  } catch {
    localStorage.setItem("long_term_goals", "[]");
    return [];
  }
};

export const saveLongTermGoals = (goals) => {
  localStorage.setItem("long_term_goals", JSON.stringify(goals));
};
