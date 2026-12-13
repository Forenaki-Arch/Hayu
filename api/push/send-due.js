const { config, loadSubs, saveSubs, dueTasks, json } = require("../_lib/push");
module.exports = async (req, res) => {
  const c = config();
  const given = req.headers["x-hayu-secret"] || "";
  if (!c.secret || given !== c.secret) return json(res, 401, { ok: false, error: "unauthorized" });
  const dry = /[?&]dryRun=1/.test(req.url || "");
  const subs = await loadSubs();
  const now = Date.now();
  let sent = 0, failed = 0, pruned = 0;
  const decisions = [];
  let webpush = null;
  if (!dry && c.publicKey && c.privateKey) {
    webpush = await import("web-push");
    webpush.setVapidDetails(c.subject, c.publicKey, c.privateKey);
  }
  const keep = [];
  for (const rec of subs) {
    const due = dueTasks(rec, now);
    decisions.push({ due: due.length > 0, tasks: due.map(t => t.title) });
    let dead = false;
    if (!dry && webpush) {
      for (const t of due) {
        try {
          await webpush.sendNotification(rec.subscription, JSON.stringify({ title: t.title, body: t.body, url: "/" }));
          rec.sent = [...(rec.sent || []), t.title + "@" + t.dueAt].slice(-80); sent++;
        } catch (e) {
          failed++;
          if (e && (e.statusCode === 404 || e.statusCode === 410)) dead = true;
        }
      }
    }
    if (dead) pruned++; else keep.push(rec);
  }
  if (!dry) await saveSubs(keep);
  json(res, 200, { ok: true, dryRun: dry, total: subs.length, sent, failed, pruned, decisions });
};
