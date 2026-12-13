const assert = require("assert");
const L = require("../assets/js/logic.js");
let n = 0; const t = (name, fn) => { fn(); n++; console.log("✓", name); };

t("wet forecast 24 pouches = 12 days", () => assert.strictEqual(L.daysLeft(24, 2), 12));
t("wet critical at 4 pouches", () => assert.strictEqual(L.stockStatus(4, 2).level, "critical"));
t("feed consumes exactly 1 pouch, no double-log same slot", () => {
  const s = { wet: { stock: 10, log: [] } };
  const now = new Date("2026-12-13T08:05:00").getTime();
  assert.strictEqual(L.feedWet(s, "08:00", "Enzo", now).ok, true);
  assert.strictEqual(s.wet.stock, 9);
  assert.strictEqual(L.feedWet(s, "08:00", "Alessia", now).ok, false);
  assert.strictEqual(L.feedWet(s, "17:00", "Alessia", now).ok, true);
  assert.strictEqual(s.wet.stock, 8);
});
t("feed blocked when empty", () => assert.strictEqual(L.feedWet({ wet: { stock: 0, log: [] } }, "08:00", "Enzo").ok, false));
t("next feeding slots", () => {
  assert.strictEqual(L.nextFeeding(new Date("2026-12-13T07:00:00").getTime()).slot, "08:00");
  assert.strictEqual(L.nextFeeding(new Date("2026-12-13T09:00:00").getTime()).slot, "17:00");
  assert.strictEqual(L.nextFeeding(new Date("2026-12-13T18:00:00").getTime()).slot, "08:00");
});
t("water due after 2 days, overdue after 3", () => {
  const now = Date.now();
  assert.strictEqual(L.dueInfo(now - 1 * L.DAY, 2, now).state, "ok");
  assert.strictEqual(L.dueInfo(now - 2 * L.DAY, 2, now).state, "due");
  assert.strictEqual(L.dueInfo(now - 3.2 * L.DAY, 2, now).state, "overdue");
});
t("streak counts consecutive days incl. yesterday grace", () => {
  assert.strictEqual(L.streakFromDays(["2026-12-11", "2026-12-12", "2026-12-13"], "2026-12-13"), 3);
  assert.strictEqual(L.streakFromDays(["2026-12-11", "2026-12-12"], "2026-12-13"), 2);
  assert.strictEqual(L.streakFromDays([], "2026-12-13"), 0);
});
t("levels progress", () => { assert.strictEqual(L.levelFor(0).level, 1); assert.strictEqual(L.levelFor(240).level, 2); assert.ok(L.levelFor(240).progress > .9); });
t("scenes: buonanotte all off, cinema tv+dim, mattina curtains open", () => {
  const dev = () => JSON.parse(JSON.stringify({ lampLiving: { on: true }, lampBed: { on: true }, lampKitchen: { on: true }, tv: { on: true }, curtains: { on: "open" }, vacuum: { on: true }, doorbell: { on: true } }));
  let d = L.applyScene(dev(), "buonanotte");
  assert.strictEqual(d.tv.on, false); assert.strictEqual(d.lampLiving.on, false); assert.strictEqual(d.curtains.on, "closed");
  d = L.applyScene(dev(), "cinema");
  assert.strictEqual(d.tv.on, true); assert.strictEqual(d.lampLiving.on, "dim");
  d = L.applyScene(dev(), "mattina");
  assert.strictEqual(d.curtains.on, "open"); assert.strictEqual(d.tv.on, false);
});
t("energy score rewards off devices", () => {
  assert.ok(L.energyScore({ a: { on: false, watts: 100 } }) > L.energyScore({ a: { on: true, watts: 100 } }));
});
t("sanitize corrupt state", () => {
  const seed = { wet: { stock: 24 }, kibble: { stockKg: 3, gramsPerDay: 90 }, points: 0, cats: [], stocks: [], shopping: [], expenses: [], maintenance: [], activity: [], badges: [], devices: {} };
  const s = L.sanitizeState({ wet: { stock: -5 }, kibble: { stockKg: "x", gramsPerDay: 0 }, points: NaN, cats: "no" }, seed);
  assert.strictEqual(s.wet.stock, 0); assert.ok(Array.isArray(s.cats)); assert.strictEqual(s.points, 0);
});
console.log("\n" + n + " logic tests passed");
