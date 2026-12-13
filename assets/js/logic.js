/* HAYU pure logic — shared by app and tests (UMD). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HayuLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DAY = 86400000;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, Number(n) || 0));
  const round1 = n => Math.round(n * 10) / 10;

  function daysLeft(stock, perDay) {
    if (!(perDay > 0)) return Infinity;
    return Math.max(0, Math.floor((Number(stock) || 0) / perDay));
  }
  function stockStatus(stock, perDay, warnDays) {
    const d = daysLeft(stock, perDay);
    if (d <= 2) return { level: "critical", days: d, label: d <= 0 ? "Finito!" : "Solo " + d + " giorni" };
    if (d <= (warnDays || 7)) return { level: "warn", days: d, label: d + " giorni rimasti" };
    return { level: "ok", days: d, label: d + " giorni rimasti" };
  }
  /* Wet food: 2 pouches/day total (half each cat 08:00, half each 17:00).
     Each feeding slot consumes exactly 1 pouch. */
  function feedWet(state, slot, who, now) {
    now = now || Date.now();
    if (state.wet.stock <= 0) return { ok: false, reason: "empty" };
    const key = slotKey(slot, now);
    if (state.wet.log.some(e => e.key === key)) return { ok: false, reason: "already" };
    state.wet.stock = round1(state.wet.stock - 1);
    state.wet.log.unshift({ key, slot, who, at: now });
    return { ok: true, stock: state.wet.stock };
  }
  function slotKey(slot, now) {
    const d = new Date(now);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() + ":" + slot;
  }
  function nextFeeding(now) {
    const d = new Date(now);
    const slots = [[8, "08:00"], [17, "17:00"]];
    for (const [h, label] of slots) {
      const t = new Date(d); t.setHours(h, 0, 0, 0);
      if (now < t.getTime()) return { slot: label, at: t.getTime() };
    }
    const t = new Date(d); t.setDate(t.getDate() + 1); t.setHours(8, 0, 0, 0);
    return { slot: "08:00", at: t.getTime() };
  }
  function dueInfo(lastAt, intervalDays, now) {
    if (!lastAt) return { state: "due", overdueDays: 0, dueAt: now };
    const dueAt = lastAt + intervalDays * DAY;
    const diff = now - dueAt;
    if (diff >= DAY) return { state: "overdue", overdueDays: Math.floor(diff / DAY), dueAt };
    if (diff >= 0) return { state: "due", overdueDays: 0, dueAt };
    if (diff >= -12 * 3600000) return { state: "soon", overdueDays: 0, dueAt };
    return { state: "ok", overdueDays: 0, dueAt };
  }
  function streakFromDays(dayKeys, todayKey) {
    const set = new Set(dayKeys);
    let streak = 0;
    const d = new Date(todayKey + "T12:00:00");
    if (!set.has(todayKey)) d.setDate(d.getDate() - 1);
    while (true) {
      const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      if (!set.has(k)) break;
      streak++; d.setDate(d.getDate() - 1);
      if (streak > 3650) break;
    }
    return streak;
  }
  function levelFor(points) {
    const levels = [0, 100, 250, 500, 900, 1400, 2100, 3000, 4200, 6000];
    let lvl = 1;
    levels.forEach((t, i) => { if (points >= t) lvl = i + 1; });
    const cur = levels[lvl - 1], next = levels[lvl] || null;
    return { level: lvl, progress: next ? clamp((points - cur) / (next - cur), 0, 1) : 1, nextAt: next };
  }
  const SCENES = {
    buonanotte: { lampLiving: false, lampBed: false, lampKitchen: false, tv: false, curtains: "closed", vacuum: false, doorbell: true },
    cinema: { lampLiving: "dim", lampBed: false, lampKitchen: false, tv: true, curtains: "closed", vacuum: false, doorbell: true },
    mattina: { lampLiving: true, lampBed: true, lampKitchen: true, tv: false, curtains: "open", vacuum: false, doorbell: true }
  };
  function applyScene(devices, scene) {
    const s = SCENES[scene]; if (!s) return devices;
    Object.keys(s).forEach(k => { if (devices[k]) devices[k].on = s[k]; });
    return devices;
  }
  function energyScore(devices) {
    let score = 100;
    Object.values(devices).forEach(d => {
      if (d.on === true) score -= (d.watts || 10) / 4;
      else if (d.on === "dim") score -= (d.watts || 10) / 12;
    });
    return Math.max(0, Math.round(score));
  }
  function sanitizeState(raw, seed) {
    if (!raw || typeof raw !== "object") return structuredCloneSafe(seed);
    const s = Object.assign(structuredCloneSafe(seed), raw);
    s.wet.stock = clamp(s.wet.stock, 0, 9999);
    s.kibble.stockKg = clamp(s.kibble.stockKg, 0, 999);
    s.kibble.gramsPerDay = clamp(s.kibble.gramsPerDay, 1, 2000);
    s.points = clamp(s.points, 0, 1e9);
    ["cats", "stocks", "shopping", "expenses", "maintenance", "activity", "badges"].forEach(k => {
      if (!Array.isArray(s[k])) s[k] = structuredCloneSafe(seed[k] || []);
    });
    if (!s.devices || typeof s.devices !== "object") s.devices = structuredCloneSafe(seed.devices);
    return s;
  }
  function structuredCloneSafe(o) { return JSON.parse(JSON.stringify(o)); }
  function fmtDate(ts) {
    if (!ts) return "—";
    return new Date(ts).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
  }
  function relDays(ts, now) {
    const d = Math.round((ts - now) / DAY);
    if (d === 0) return "oggi"; if (d === 1) return "domani"; if (d === -1) return "ieri";
    return d > 0 ? "tra " + d + " giorni" : Math.abs(d) + " giorni fa";
  }
  return { DAY, clamp, round1, daysLeft, stockStatus, feedWet, slotKey, nextFeeding, dueInfo, streakFromDays, levelFor, SCENES, applyScene, energyScore, sanitizeState, fmtDate, relDays };
});
