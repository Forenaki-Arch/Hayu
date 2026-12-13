const { loadSubs, saveSubs, cleanTasks, json, body } = require("../_lib/push");
module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { ok: false });
  const b = await body(req);
  if (!b.subscription || !b.subscription.endpoint) return json(res, 400, { ok: false, error: "bad-subscription" });
  const subs = await loadSubs();
  const i = subs.findIndex(s => s.subscription.endpoint === b.subscription.endpoint);
  const rec = { subscription: b.subscription, tasks: cleanTasks(b.tasks), sent: i >= 0 ? subs[i].sent || [] : [], updatedAt: Date.now() };
  if (i >= 0) subs[i] = rec; else subs.push(rec);
  await saveSubs(subs.slice(-200));
  json(res, 200, { ok: true, total: subs.length });
};
