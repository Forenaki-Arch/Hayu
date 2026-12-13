const { loadSubs, saveSubs, cleanTasks, json, body } = require("../_lib/push");
module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { ok: false });
  const b = await body(req);
  const subs = await loadSubs();
  const rec = subs.find(s => s.subscription.endpoint === b.endpoint);
  if (!rec) return json(res, 404, { ok: false, error: "unknown-endpoint" });
  rec.tasks = cleanTasks(b.tasks); rec.updatedAt = Date.now();
  await saveSubs(subs);
  json(res, 200, { ok: true, tasks: rec.tasks.length });
};
