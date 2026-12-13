const { config, json } = require("../_lib/push");
module.exports = (req, res) => {
  const c = config();
  if (!c.publicKey) return json(res, 503, { ok: false, error: "push-not-configured" });
  json(res, 200, { ok: true, publicKey: c.publicKey });
};
