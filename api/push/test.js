const { config, loadSubs, json, body } = require("../_lib/push");
module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { ok: false });
  const c = config(), b = await body(req);
  const subs = await loadSubs();
  const rec = subs.find(s => s.subscription.endpoint === b.endpoint);
  if (!rec || !c.privateKey) return json(res, 503, { ok: false, error: "not-ready" });
  try {
    const webpush = await import("web-push");
    webpush.setVapidDetails(c.subject, c.publicKey, c.privateKey);
    await webpush.sendNotification(rec.subscription, JSON.stringify({ title: "HAYU 🐱", body: "Push di prova: Haku e Yumi approvano.", url: "/" }));
    json(res, 200, { ok: true });
  } catch (e) { json(res, 502, { ok: false, error: "push-failed" }); }
};
