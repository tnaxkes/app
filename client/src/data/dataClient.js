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
