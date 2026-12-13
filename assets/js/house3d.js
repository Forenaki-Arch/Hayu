/* HAYU 3D house — isometric cyberpunk diorama on canvas.
   Device layer is abstracted: state comes from getDevices(), taps call
   onToggle(id). Simulated today; a real smart-home adapter can replace
   the state source without touching rendering. */
(function () {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cv, ctx, getDevices, onToggle, raf = 0, hits = [], rot = 0, tilt = 0, drag = null, t0 = performance.now();
  const ROOMS = [
    { name: "Salotto", x: 0, y: 0, w: 2.1, d: 1.7, hue: "124,58,237" },
    { name: "Cucina", x: 2.1, y: 0, w: 1.5, d: 1.7, hue: "34,211,238" },
    { name: "Camera", x: 0, y: 1.7, w: 2.1, d: 1.5, hue: "244,114,182" },
    { name: "Ingresso", x: 2.1, y: 1.7, w: 1.5, d: 1.5, hue: "52,211,153" }
  ];
  function init(canvas, gd, ot) {
    cv = canvas; ctx = cv.getContext("2d"); getDevices = gd; onToggle = ot;
    resize(); addEventListener("resize", resize);
    cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 7) drag.moved = true;
      if (drag.moved) { rot = Math.max(-.35, Math.min(.35, rot + dx * .002)); tilt = Math.max(-.18, Math.min(.3, tilt + dy * .0015)); drag.x = e.clientX; drag.y = e.clientY; }
    });
    cv.addEventListener("pointerup", e => {
      if (drag && !drag.moved) {
        const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        const hit = hits.slice().reverse().find(h => Math.hypot(h.x - x, h.y - y) <= h.r);
        if (hit) onToggle(hit.id);
      }
      drag = null;
    });
    loop();
  }
  function resize() {
    const dpr = Math.min(1.75, devicePixelRatio || 1), r = cv.getBoundingClientRect();
    cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function loop() { if (!cv || !cv.isConnected) return; draw(); if (!reduced) raf = requestAnimationFrame(loop); }
  function proj(x, y, z, W, H) {
    const s = Math.min(W, H * 1.55) / 6.4;
    const cx = W / 2, cy = H * .16;
    const rx = x - 1.8, ry = y - 1.6;
    const px = rx * Math.cos(rot) - ry * Math.sin(rot) * .35;
    const py = (rx * Math.sin(rot) * .35 + ry) * .52;
    return [cx + (px - py * .0 + (rx - ry) * .62) * s * .72, cy + (px * .0 + (rx + ry) * .34 - z) * s + tilt * 40];
  }
  function poly(pts, fill, stroke) {
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  function box(x, y, w, d, h, W, H, top, side) {
    const a = proj(x, y, 0, W, H), b = proj(x + w, y, 0, W, H), c = proj(x + w, y + d, 0, W, H), e = proj(x, y + d, 0, W, H);
    const a2 = proj(x, y, h, W, H), b2 = proj(x + w, y, h, W, H), c2 = proj(x + w, y + d, h, W, H), e2 = proj(x, y + d, h, W, H);
    poly([e, c, c2, e2], side); poly([b, c, c2, b2], side);
    poly([a2, b2, c2, e2], top, "rgba(167,139,250,.35)");
    return c2;
  }
  function glow(x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color.replace("A", a)); g.addColorStop(1, color.replace("A", 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  function cat(x, y, s, body, t, phase) {
    const bob = reduced ? 0 : Math.sin(t * 2.2 + phase) * 2.2;
    y += bob;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -8, 8.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, -14); ctx.lineTo(9, -22); ctx.lineTo(13, -15); ctx.moveTo(15, -15); ctx.lineTo(20, -22); ctx.lineTo(21, -13); ctx.fill();
    ctx.strokeStyle = body; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(-24, -10 + Math.sin(t * 3 + phase) * 4, -20, -18); ctx.stroke();
    ctx.fillStyle = "#0a0618"; ctx.beginPath(); ctx.arc(16, -9, 1.6, 0, 7); ctx.fill();
    ctx.restore();
  }
  function draw() {
    if (!cv || !cv.isConnected) return;
    const r = cv.getBoundingClientRect(), W = r.width, H = r.height;
    const dev = getDevices(), t = (performance.now() - t0) / 1000;
    const hour = new Date().getHours(), night = hour >= 20 || hour < 7;
    hits = [];
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, night ? "#070313" : "#0d0724"); bg.addColorStop(1, "#160a36");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // stars / particles
    ctx.fillStyle = "rgba(200,190,255,.7)";
    for (let i = 0; i < 46; i++) {
      const x = (i * 137.5) % W, y = (i * 71.3) % (H * .5);
      ctx.globalAlpha = .25 + .55 * Math.abs(Math.sin(t * .8 + i));
      ctx.fillRect(x, y, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
    // base platform
    box(-.25, -.25, 4.1, 3.7, .12, W, H, "rgba(38,22,84,.9)", "rgba(18,10,44,.95)");
    ROOMS.forEach(rm => {
      const lampOn = (rm.name === "Salotto" && dev.lampLiving.on) || (rm.name === "Cucina" && dev.lampKitchen.on) || (rm.name === "Camera" && dev.lampBed.on);
      const dim = lampOn === "dim";
      const floor = lampOn ? `rgba(${rm.hue},${dim ? .22 : .34})` : `rgba(${rm.hue},.10)`;
      box(rm.x, rm.y, rm.w, rm.d, .06, W, H, floor, "rgba(14,8,34,.9)");
      // back walls
      const a = proj(rm.x, rm.y, 0, W, H), b = proj(rm.x + rm.w, rm.y, 0, W, H);
      const a2 = proj(rm.x, rm.y, .95, W, H), b2 = proj(rm.x + rm.w, rm.y, .95, W, H);
      poly([a, b, b2, a2], `rgba(${rm.hue},${lampOn ? .13 : .05})`, `rgba(${rm.hue},.4)`);
      const e = proj(rm.x, rm.y + rm.d, 0, W, H), e2 = proj(rm.x, rm.y + rm.d, .95, W, H);
      poly([a, e, e2, a2], `rgba(${rm.hue},${lampOn ? .08 : .03})`, `rgba(${rm.hue},.28)`);
      const label = proj(rm.x + rm.w / 2, rm.y + .12, 1.08, W, H);
      ctx.fillStyle = "rgba(230,224,255,.85)"; ctx.font = "700 10px system-ui"; ctx.textAlign = "center";
      ctx.fillText(rm.name.toUpperCase(), label[0], label[1]);
    });
    const P = (x, y, z) => proj(x, y, z || 0, W, H);
    // sofa + TV (salotto)
    box(.25, .95, 1.15, .42, .34, W, H, "rgba(124,58,237,.75)", "rgba(76,29,149,.9)");
    box(.25, .95, 1.15, .14, .55, W, H, "rgba(139,92,246,.8)", "rgba(76,29,149,.9)");
    const tvC = P(.82, .18, .62);
    ctx.save(); ctx.translate(tvC[0], tvC[1]);
    ctx.fillStyle = "#050208"; ctx.strokeStyle = dev.tv.on ? "#22d3ee" : "rgba(167,139,250,.6)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-52, -30, 104, 58, 7); ctx.fill(); ctx.stroke();
    if (dev.tv.on) {
      const g = ctx.createLinearGradient(-52, -30, 52, 28);
      g.addColorStop(0, "#164e63"); g.addColorStop(.5, "#7c3aed"); g.addColorStop(1, "#db2777");
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-48, -26, 96, 50, 5); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.font = "800 13px system-ui"; ctx.textAlign = "center";
      ctx.fillText("▶ HAYU TV", 0, 2);
      ctx.font = "10px system-ui"; ctx.fillText("film · serie · gatti", 0, 17);
      glow(0, 0, 105, "rgba(34,211,238,A)", .30);
    } else { ctx.fillStyle = "rgba(167,139,250,.5)"; ctx.font = "700 11px system-ui"; ctx.textAlign = "center"; ctx.fillText("TV", 0, 4); }
    ctx.restore(); hits.push({ id: "tv", x: tvC[0], y: tvC[1], r: 58 });
    // curtains (salotto right wall)
    const cu = P(1.95, .25, .62), open = dev.curtains.on === "open";
    ctx.save(); ctx.translate(cu[0], cu[1]);
    ctx.fillStyle = open ? "rgba(34,211,238,.20)" : "rgba(88,28,135,.92)";
    ctx.strokeStyle = "rgba(167,139,250,.7)";
    ctx.beginPath(); ctx.roundRect(-26, -42, 52, 78, 6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.28)";
    for (let i = -18; i <= 18; i += 9) { ctx.beginPath(); ctx.moveTo(open ? i * 1.7 : i, -40); ctx.lineTo(open ? i * 1.7 : i, 34); ctx.stroke(); }
    if (open && !night) glow(0, 0, 66, "rgba(251,191,36,A)", .22);
    ctx.restore(); hits.push({ id: "curtains", x: cu[0], y: cu[1], r: 44 });
    // kitchen counter + fridge
    box(2.3, .18, 1.1, .4, .5, W, H, "rgba(8,145,178,.65)", "rgba(8,74,110,.9)");
    box(3.05, .75, .42, .42, 1.0, W, H, "rgba(148,197,255,.5)", "rgba(51,65,110,.95)");
    // bed
    box(.25, 2.05, 1.25, .85, .32, W, H, "rgba(219,39,119,.55)", "rgba(131,24,67,.9)");
    box(.3, 2.1, .5, .32, .44, W, H, "rgba(255,255,255,.85)", "rgba(190,180,220,.9)");
    // lamps
    [["lampLiving", .35, .35], ["lampKitchen", 2.45, .45], ["lampBed", 1.75, 2.0]].forEach(([id, x, y]) => {
      const p = P(x, y, .78), on = dev[id].on;
      if (on) glow(p[0], p[1], on === "dim" ? 62 : 108, "rgba(251,191,36,A)", on === "dim" ? .26 : .42);
      ctx.strokeStyle = "rgba(220,210,255,.75)"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(p[0], p[1] + 30); ctx.lineTo(p[0], p[1] + 4); ctx.stroke();
      ctx.fillStyle = on ? "#fde68a" : "#3b3263";
      ctx.beginPath(); ctx.moveTo(p[0] - 13, p[1] + 5); ctx.lineTo(p[0] + 13, p[1] + 5); ctx.lineTo(p[0] + 7, p[1] - 13); ctx.lineTo(p[0] - 7, p[1] - 13); ctx.closePath(); ctx.fill();
      if (on) { ctx.fillStyle = "#fff7d6"; ctx.beginPath(); ctx.arc(p[0], p[1] + 2, 4.5, 0, 7); ctx.fill(); }
      hits.push({ id, x: p[0], y: p[1], r: 40 });
    });
    // speaker
    const sp = P(1.62, 1.25, .42);
    box(1.5, 1.12, .26, .26, .42, W, H, "rgba(30,20,60,.95)", "rgba(16,10,38,.95)");
    if (dev.speaker.on) {
      ctx.strokeStyle = "rgba(34,211,238,.8)"; ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(sp[0], sp[1], 9 + i * 8 + Math.sin(t * 4 - i) * 2, -.9, .9); ctx.stroke(); }
    }
    ctx.fillStyle = dev.speaker.on ? "#22d3ee" : "#554a86"; ctx.beginPath(); ctx.arc(sp[0], sp[1], 5, 0, 7); ctx.fill();
    hits.push({ id: "speaker", x: sp[0], y: sp[1], r: 36 });
    // vacuum (moves when on)
    const vx = dev.vacuum.on && !reduced ? 1.05 + Math.sin(t * .55) * .62 : 3.25;
    const vy = dev.vacuum.on && !reduced ? 1.32 + Math.cos(t * .8) * .22 : 2.75;
    const vp = P(vx, vy, .07);
    ctx.save(); ctx.translate(vp[0], vp[1]); ctx.scale(1, .55);
    ctx.fillStyle = "#1e1545"; ctx.strokeStyle = dev.vacuum.on ? "#34d399" : "rgba(167,139,250,.6)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dev.vacuum.on ? "#34d399" : "#554a86"; ctx.beginPath(); ctx.arc(0, -4, 4.5, 0, 7); ctx.fill();
    ctx.restore(); hits.push({ id: "vacuum", x: vp[0], y: vp[1], r: 38 });
    // doorbell
    const db = P(3.35, 1.95, .68);
    if (dev.doorbell.on) glow(db[0], db[1], 42, "rgba(52,211,153,A)", .35);
    ctx.fillStyle = "#0b2e25"; ctx.strokeStyle = dev.doorbell.on ? "#34d399" : "#554a86"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(db[0] - 10, db[1] - 16, 20, 32, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dev.doorbell.on ? "#a7f3d0" : "#554a86"; ctx.beginPath(); ctx.arc(db[0], db[1] - 6, 4, 0, 7); ctx.fill();
    hits.push({ id: "doorbell", x: db[0], y: db[1], r: 36 });
    // cats: Haku on sofa, Yumi exploring
    const haku = P(.72, 1.08, .48); cat(haku[0], haku[1], .95, "#c7d2fe", t, 0);
    const yx = reduced ? 2.6 : 2.6 + Math.sin(t * .4) * .35, yy = reduced ? 1.15 : 1.15 + Math.cos(t * .33) * .18;
    const yumi = P(yx, yy, .12); cat(yumi[0], yumi[1], .8, "#2b2447", t, 2.4);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(yumi[0] + 8, yumi[1] - 12, 2.6, 0, 7); ctx.fill();
    // night veil
    if (night) { ctx.fillStyle = "rgba(3,1,10,.20)"; ctx.fillRect(0, 0, W, H); }
  }
  window.HayuHouse = { init, redraw: draw };
})();
