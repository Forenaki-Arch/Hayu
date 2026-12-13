const assert = require("assert");
const { cleanTasks, dueTasks } = require("../api/_lib/push.js");
let n = 0; const t = (name, fn) => { fn(); n++; console.log("✓", name); };
t("cleanTasks caps and sanitizes", () => {
  const out = cleanTasks([{ title: "x".repeat(200), body: "b", dueAt: Date.now() + 1000 }, { title: "bad", dueAt: 0 }, null]);
  assert.strictEqual(out.length, 1); assert.strictEqual(out[0].title.length, 90);
});
t("dueTasks only due, recent, unsent", () => {
  const now = Date.now();
  const rec = { tasks: [
    { title: "a", dueAt: now - 1000 }, { title: "b", dueAt: now + 99999 },
    { title: "c", dueAt: now - 1000 }, { title: "d", dueAt: now - 7 * 3600000 }
  ], sent: ["c@" + (now - 1000)] };
  assert.deepStrictEqual(dueTasks(rec, now).map(x => x.title), ["a"]);
});
console.log("\n" + n + " push tests passed");
