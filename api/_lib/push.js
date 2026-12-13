/* HAYU Web Push backend: subscriptions + due tasks in Vercel Blob (or KV). */
const BLOB_PATH = "hayu/push-subscriptions.json";
const memory = global.__hayuPush || (global.__hayuPush = new Map());

function config() {
  return {
    publicKey: process.env.VAPID_PUBLIC_KEY || "",
    privateKey: process.env.VAPID_PRIVATE_KEY || "",
    subject: process.env.VAPID_SUBJECT || "mailto:hayu@example.com",
    secret: process.env.CRON_SECRET || ""
  };
}
async function loadSubs() {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { list } = await import("@vercel/blob");
      const { blobs } = await list({ prefix: BLOB_PATH });
      const hit = blobs.find(b => b.pathname === BLOB_PATH);
      if (!hit) return [];
      const res = await fetch(hit.downloadUrl || hit.url, { headers: { authorization: "Bearer " + process.env.BLOB_READ_WRITE_TOKEN } });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }
  return [...memory.values()];
}
async function saveSubs(subs) {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    await put(BLOB_PATH, JSON.stringify(subs), { access: "private", addRandomSuffix: false, contentType: "application/json", allowOverwrite: true });
    return;
  }
  memory.clear(); subs.forEach(s => memory.set(s.subscription.endpoint, s));
}
function cleanTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks.slice(0, 24).filter(t => t && typeof t === 'object').map(t => ({
    title: String(t.title || "HAYU").slice(0, 90),
    body: String(t.body || "").slice(0, 180),
    dueAt: Math.min(Date.now() + 400 * 86400000, Math.max(0, Number(t.dueAt) || 0))
  })).filter(t => t.dueAt > 0);
}
function dueTasks(record, now) {
  const sent = new Set(record.sent || []);
  return (record.tasks || []).filter(t => t.dueAt <= now && now - t.dueAt < 6 * 3600000 && !sent.has(t.title + "@" + t.dueAt));
}
function json(res, code, body) { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(body)); }
async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = ""; for await (const c of req) raw += c;
  try { return JSON.parse(raw || "{}"); } catch (e) { return {}; }
}
module.exports = { config, loadSubs, saveSubs, cleanTasks, dueTasks, json, body };
