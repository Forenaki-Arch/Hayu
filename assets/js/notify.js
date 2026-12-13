/* HAYU notifications: Web Push (Vercel backend) + local fallback. */
(function () {
  "use strict";
  function b64ToU8(s) {
    const pad = "=".repeat((4 - s.length % 4) % 4);
    const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  }
  async function enable(tasks) {
    if (!("Notification" in window)) throw new Error("Notifiche non supportate su questo dispositivo");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") throw new Error("Permesso notifiche negato");
    let push = false;
    try {
      const cfg = await (await fetch("/api/push/config")).json();
      if (cfg && cfg.publicKey && "serviceWorker" in navigator && "PushManager" in window) {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(cfg.publicKey) });
        const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subscription: sub, tasks }) });
        push = res.ok;
      }
    } catch (e) { /* local fallback below */ }
    return { push };
  }
  async function syncTasks(tasks) {
    try {
      if (!("serviceWorker" in navigator)) return;
      const reg = await navigator.serviceWorker.ready;
      const sub = reg.pushManager && await reg.pushManager.getSubscription();
      if (!sub) return;
      await fetch("/api/push/state", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint, tasks }) });
    } catch (e) {}
  }
  function localTest() {
    if ("Notification" in window && Notification.permission === "granted")
      new Notification("HAYU 🐱", { body: "Promemoria attivi: pasti, acqua, lettiere e casa sotto controllo.", icon: "/public/brand/logo.svg" });
  }
  window.HayuNotify = { enable, syncTasks, localTest };
})();
