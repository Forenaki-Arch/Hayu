/* HAYU app — cyberpunk cats + home OS. */
(function () {
  "use strict";
  const L = window.HayuLogic, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "hayu-v1";
  let state;
  try { state = L.sanitizeState(JSON.parse(localStorage.getItem(KEY) || "null"), window.HAYU_SEED); }
  catch (e) { state = JSON.parse(JSON.stringify(window.HAYU_SEED)); }
  let tab = 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} syncPush(); };
  const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  function toast(msg) {
    const box = $("#toasts");
    while (box.children.length >= 3) box.firstChild.remove();
    const el = document.createElement("div"); el.className = "toast"; el.textContent = msg;
    box.appendChild(el); setTimeout(() => el.remove(), 3600);
  }
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wrap = document.createElement("div"); wrap.className = "confetti";
    const colors = ["#22d3ee", "#a78bfa", "#f472b6", "#fbbf24", "#34d399"];
    for (let i = 0; i < 46; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = 1.6 + Math.random() * 1.6 + "s";
      p.style.animationDelay = Math.random() * .35 + "s";
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap); setTimeout(() => wrap.remove(), 3800);
  }
  function award(points, text, icon) {
    state.points += points;
    state.activity.unshift({ at: Date.now(), who: state.who, text, icon: icon || "✨" });
    state.activity = state.activity.slice(0, 60);
    const k = todayKey();
    if (!state.careDays.includes(k)) state.careDays.push(k);
    checkBadges();
  }
  function unlock(id) {
    if (state.badges.includes(id)) return;
    state.badges.push(id);
    const b = window.HAYU_BADGES.find(x => x.id === id);
    if (b) { toast("🏅 Badge sbloccato: " + b.name); confetti(); }
  }
  function checkBadges() {
    const streak = L.streakFromDays(state.careDays, todayKey());
    if (streak >= 3) unlock("streak-3");
    if (streak >= 7) unlock("streak-7");
    const today = state.activity.filter(a => new Date(a.at).toDateString() === new Date().toDateString());
    if (new Set(today.map(a => a.who)).size >= 2) unlock("duo");
  }
  function dueChip(info) {
    if (info.state === "overdue") return '<span class="chip bad">⚠️ ' + info.overdueDays + "g di ritardo</span>";
    if (info.state === "due") return '<span class="chip warn">⏰ Da fare oggi</span>';
    if (info.state === "soon") return '<span class="chip warn">Presto · ' + L.relDays(info.dueAt, Date.now()) + "</span>";
    return '<span class="chip ok">✓ ' + L.relDays(info.dueAt, Date.now()) + "</span>";
  }
  function tasksForPush() {
    const now = Date.now(), nf = L.nextFeeding(now);
    return [
      { title: "🍽️ Umido " + nf.slot, body: "Mezza bustina ciascuno a Haku e Yumi.", dueAt: nf.at },
      { title: "💧 Cambia l'acqua", body: "Acqua fresca per Haku e Yumi.", dueAt: state.water.lastAt + state.water.intervalDays * L.DAY },
      { title: "🪣 Pulisci le lettiere", body: "Via le cacchette, gatti felici.", dueAt: state.litter.scoopAt + state.litter.scoopEvery * L.DAY },
      { title: "🪣 Cambio lettiera completo", body: "Lettiera nuova in tutte le cassette.", dueAt: state.litter.changeAt + state.litter.changeEvery * L.DAY }
    ].concat(state.maintenance.map(m => ({ title: m.emoji + " " + m.name, body: "Manutenzione casa in scadenza.", dueAt: m.lastAt + m.everyDays * L.DAY })));
  }
  let pushTimer = 0;
  function syncPush() { clearTimeout(pushTimer); pushTimer = setTimeout(() => window.HayuNotify && HayuNotify.syncTasks(tasksForPush()), 1200); }

  /* ---------- HOME / 3D HOUSE ---------- */
  function renderHome() {
    const now = Date.now(), nf = L.nextFeeding(now);
    const wet = L.stockStatus(state.wet.stock, state.wet.perDay, 7);
    const water = L.dueInfo(state.water.lastAt, state.water.intervalDays, now);
    const scoop = L.dueInfo(state.litter.scoopAt, state.litter.scoopEvery, now);
    const energy = L.energyScore(state.devices);
    const lvl = L.levelFor(state.points);
    $("#panel-home").innerHTML = `
    <div id="house-wrap">
      <canvas id="house" aria-label="Modello 3D della casa: tocca lampade, TV e dispositivi"></canvas>
      <div class="house-hud">
        <span class="chip">⚡ Energia ${energy}/100</span>
        <span class="chip">⭐ Lv ${lvl.level} · ${state.points} pt</span>
        <span class="chip">🔥 Serie ${L.streakFromDays(state.careDays, todayKey())}g</span>
      </div>
      <div class="house-hint">Tocca lampade, TV, tende… · trascina per ruotare</div>
    </div>
    <div class="card">
      <h2>🎬 Scene</h2><p class="muted">Un tocco e la casa cambia umore. Simulazione pronta per Alexa/Tapo/TV veri.</p>
      <div class="scenes">
        <button class="btn scene" data-scene="mattina"><span class="ic">🌅</span>Mattina</button>
        <button class="btn scene" data-scene="cinema"><span class="ic">🎬</span>Cinema</button>
        <button class="btn scene" data-scene="buonanotte"><span class="ic">🌙</span>Buonanotte</button>
      </div>
    </div>
    <div class="card">
      <h2>Oggi in casa</h2>
      <div class="list">
        <div class="item"><span style="font-size:24px">🍽️</span><div class="grow"><div class="t">Prossimo umido ${nf.slot}</div><div class="s">Mezza bustina ciascuno · scorte ${state.wet.stock} bustine</div></div><span class="chip ${wet.level === "ok" ? "ok" : wet.level}">${wet.label}</span></div>
        <div class="item"><span style="font-size:24px">💧</span><div class="grow"><div class="t">Acqua</div><div class="s">Ultimo cambio ${L.fmtDate(state.water.lastAt)}</div></div>${dueChip(water)}</div>
        <div class="item"><span style="font-size:24px">🪣</span><div class="grow"><div class="t">Lettiere</div><div class="s">Pulizia ${L.fmtDate(state.litter.scoopAt)}</div></div>${dueChip(scoop)}</div>
      </div>
      <div class="row wrap" style="margin-top:12px">
        <button class="btn primary" id="quick-feed">🍽️ Umido fatto</button>
        <button class="btn cy" id="quick-water">💧 Acqua cambiata</button>
        <button class="btn" id="quick-scoop">🪣 Lettiere pulite</button>
      </div>
    </div>
    <div class="card">
      <h2>Dispositivi</h2><p class="muted">Stato simulato e salvato sul telefono. Architettura pronta per il controllo reale.</p>
      <div class="devices">${Object.entries(state.devices).map(([id, d]) => `
        <button class="device ${d.on ? "on" : ""}" data-device="${id}">
          <span class="dot"></span><span><span class="nm">${esc(d.name)}</span><br><span class="rm">${esc(d.room)} · ${d.on === "dim" ? "luce soffusa" : d.on === "open" ? "aperte" : d.on === "closed" ? "chiuse" : d.on ? "acceso" : "spento"}</span></span>
        </button>`).join("")}
      </div>
    </div>
    <div class="card"><h2>Attività recente</h2><div class="list">
      ${state.activity.slice(0, 6).map(a => `<div class="item"><span style="font-size:20px">${a.icon}</span><div class="grow"><div class="t">${esc(a.who)} ${esc(a.text)}</div><div class="s">${new Date(a.at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div></div></div>`).join("") || '<p class="muted">Ancora niente. Tocca a voi!</p>'}
    </div></div>`;
    HayuHouse.init($("#house"), () => state.devices, toggleDevice);
    $$("#panel-home [data-scene]").forEach(b => b.onclick = () => applyScene(b.dataset.scene));
    $$("#panel-home [data-device]").forEach(b => b.onclick = () => toggleDevice(b.dataset.device));
    $("#quick-feed").onclick = () => feedNext();
    $("#quick-water").onclick = () => doWater();
    $("#quick-scoop").onclick = () => doScoop();
  }
  function toggleDevice(id) {
    const d = state.devices[id]; if (!d) return;
    if (d.kind === "curtains") d.on = d.on === "open" ? "closed" : "open";
    else if (d.on === "dim") d.on = true;
    else d.on = !d.on;
    award(2, "ha " + (d.on ? "attivato" : "spento") + " " + d.name, "🏠");
    toast((d.on ? "🟢 " : "⚪ ") + d.name + (d.kind === "curtains" ? (d.on === "open" ? " aperte" : " chiuse") : d.on ? " acceso" : " spento"));
    save(); renderHome();
  }
  function applyScene(name) {
    L.applyScene(state.devices, name);
    award(name === "buonanotte" ? 15 : 8, "ha attivato la scena " + name, name === "cinema" ? "🎬" : name === "buonanotte" ? "🌙" : "🌅");
    if (name === "buonanotte") unlock("eco");
    if (name === "cinema") unlock("cinema");
    toast(name === "cinema" ? "🎬 Cinema: TV accesa, luci soffuse, tende chiuse" : name === "buonanotte" ? "🌙 Buonanotte: tutto spento, +15 pt eco" : "🌅 Mattina: luce e tende aperte");
    confetti(); save(); renderHome();
  }
  function feedNext() {
    const slot = new Date().getHours() < 12 ? "08:00" : "17:00";
    const res = L.feedWet(state, slot, state.who);
    if (!res.ok) { toast(res.reason === "empty" ? "⚠️ Bustine finite! Aggiungile alle scorte" : "✓ Umido " + slot + " già registrato"); return; }
    award(10, "ha dato l'umido delle " + slot, "🍽️"); unlock("primo-pasto");
    toast("🍽️ Umido " + slot + " fatto da " + state.who + " · restano " + state.wet.stock + " bustine");
    confetti(); save(); renderAll();
  }
  function doWater() {
    state.water.lastAt = Date.now();
    award(8, "ha cambiato l'acqua", "💧");
    const count = state.activity.filter(a => a.text.includes("acqua")).length;
    if (count >= 10) unlock("acqua-10");
    toast("💧 Acqua fresca! Prossimo cambio tra 2 giorni");
    save(); renderAll();
  }
  function doScoop() {
    state.litter.scoopAt = Date.now();
    award(8, "ha pulito le lettiere", "🪣");
    toast("🪣 Lettiere pulite, Haku e Yumi approvano");
    save(); renderAll();
  }

  /* ---------- CATS ---------- */
  function weightChart(cat) {
    const w = cat.weights.slice().sort((a, b) => a.at - b.at);
    if (w.length < 2) return "";
    const min = Math.min(...w.map(p => p.kg)) - .2, max = Math.max(...w.map(p => p.kg)) + .2;
    const pts = w.map((p, i) => [20 + i * (300 / (w.length - 1)), 92 - (p.kg - min) / (max - min) * 74]);
    const line = pts.map(p => p.join(",")).join(" ");
    return `<svg viewBox="0 0 340 110" class="chart" role="img" aria-label="Grafico peso ${esc(cat.name)}">
      <defs><linearGradient id="wg-${cat.id}" x1="0" x2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs>
      <polyline points="${line}" fill="none" stroke="url(#wg-${cat.id})" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#0a0618" stroke="${cat.color}" stroke-width="3"/><text x="${p[0]}" y="${p[1] - 11}" fill="#e9e4ff" font-size="11" font-weight="700" text-anchor="middle">${w[i].kg}</text>`).join("")}
    </svg>`;
  }
  function renderCats() {
    const now = Date.now();
    const wet = L.stockStatus(state.wet.stock, state.wet.perDay, 7);
    const kibDays = L.daysLeft(state.kibble.stockKg * 1000, state.kibble.gramsPerDay);
    const water = L.dueInfo(state.water.lastAt, state.water.intervalDays, now);
    const scoop = L.dueInfo(state.litter.scoopAt, state.litter.scoopEvery, now);
    const change = L.dueInfo(state.litter.changeAt, state.litter.changeEvery, now);
    $("#panel-cats").innerHTML = `
    <div class="card">
      <h2>🍽️ Pasti umido</h2>
      <p class="muted">2 bustine al giorno: mezza ciascuno alle 08:00, mezza ciascuno alle 17:00.</p>
      <div class="row"><div class="big">${state.wet.stock}</div><div><div><b>bustine in scorta</b></div><span class="chip ${wet.level === "ok" ? "ok" : wet.level}">${wet.label}</span></div></div>
      <div class="bar"><i class="${wet.level === "ok" ? "" : wet.level}" style="width:${Math.min(100, wet.days / 14 * 100)}%"></i></div>
      <div class="row wrap">
        <button class="btn primary" data-feed="08:00">🌅 Umido 08:00</button>
        <button class="btn primary" data-feed="17:00">🌇 Umido 17:00</button>
        <button class="btn" id="wet-add">+24 bustine</button>
      </div>
      <p class="muted">Ultimi pasti: ${state.wet.log.slice(0, 4).map(e => e.slot + " · " + esc(e.who)).join(" — ") || "nessuno registrato"}</p>
    </div>
    <div class="card">
      <h2>🥣 Crocchette</h2>
      <div class="row"><div class="big">${state.kibble.stockKg}<small style="font-size:16px"> kg</small></div>
      <div><span class="chip ${kibDays <= 7 ? "warn" : "ok"}">${kibDays} giorni stimati</span><div class="muted">Consumo ${state.kibble.gramsPerDay} g/giorno (modificabile)</div></div></div>
      <div class="form" style="margin-top:10px">
        <input id="kib-grams" type="number" min="1" max="2000" value="${state.kibble.gramsPerDay}" aria-label="Grammi al giorno">
        <button class="btn" id="kib-save">Salva consumo</button>
      </div>
      <div class="row wrap" style="margin-top:10px">
        <button class="btn small" id="kib-use">Usati 500 g</button>
        <button class="btn small" id="kib-add">+2 kg sacco nuovo</button>
      </div>
    </div>
    <div class="card">
      <h2>💧 Acqua & 🪣 Lettiere</h2>
      <div class="list">
        <div class="item"><span style="font-size:24px">💧</span><div class="grow"><div class="t">Cambio acqua · ogni 2 giorni</div><div class="s">Ultimo ${L.fmtDate(state.water.lastAt)}</div></div>${dueChip(water)}<button class="btn small cy" id="water-done">Fatto</button></div>
        <div class="item"><span style="font-size:24px">🪣</span><div class="grow"><div class="t">Pulizia lettiere · ogni 1–2 giorni</div><div class="s">Ultima ${L.fmtDate(state.litter.scoopAt)}</div></div>${dueChip(scoop)}<button class="btn small cy" id="scoop-done">Fatto</button></div>
        <div class="item"><span style="font-size:24px">✨</span><div class="grow"><div class="t">Cambio completo · ogni 2–3 giorni</div><div class="s">Ultimo ${L.fmtDate(state.litter.changeAt)}</div></div>${dueChip(change)}<button class="btn small cy" id="change-done">Fatto</button></div>
      </div>
    </div>
    ${state.cats.map(cat => `
    <div class="card">
      <div class="cat-hero">
        <div class="cat-face">${cat.emoji}</div>
        <div><h2 style="color:${cat.color}">${esc(cat.name)}</h2>
        <div class="muted">${esc(cat.age)} · ${cat.weightKg} kg</div>
        <div class="muted">${esc(cat.notes)}</div></div>
      </div>
      <h3 style="margin-top:14px">⚖️ Peso (kg)</h3>${weightChart(cat)}
      <div class="form"><input id="w-${cat.id}" type="number" step="0.05" min="0.5" max="20" placeholder="Nuovo peso kg" aria-label="Nuovo peso ${esc(cat.name)}">
      <button class="btn" data-weight="${cat.id}">Registra</button></div>
      <h3 style="margin-top:16px">💉 Vaccini</h3><div class="list">
        ${cat.vaccines.map(v => `<div class="item"><span>💉</span><div class="grow"><div class="t">${esc(v.name)}</div><div class="s">Fatto ${L.fmtDate(v.at)} · richiamo ${L.fmtDate(v.nextAt)} (${L.relDays(v.nextAt, now)})</div></div>${v.nextAt - now < 30 * L.DAY ? '<span class="chip warn">In arrivo</span>' : '<span class="chip ok">Coperto</span>'}</div>`).join("")}
      </div>
      <h3 style="margin-top:16px">🩺 Veterinario</h3><div class="list">
        ${cat.vet.map(v => `<div class="item"><span>${v.future ? "📅" : "🩺"}</span><div class="grow"><div class="t">${esc(v.name)}</div><div class="s">${L.fmtDate(v.at)} · ${L.relDays(v.at, now)}</div></div></div>`).join("")}
      </div>
      <div class="row wrap" style="margin-top:12px"><button class="btn small" data-vet="${cat.id}">+ Visita / vaccino</button></div>
    </div>`).join("")}`;
    $$("#panel-cats [data-feed]").forEach(b => b.onclick = () => {
      const res = L.feedWet(state, b.dataset.feed, state.who);
      if (!res.ok) { toast(res.reason === "empty" ? "⚠️ Bustine finite!" : "✓ Già registrato oggi"); return; }
      award(10, "ha dato l'umido delle " + b.dataset.feed, "🍽️"); unlock("primo-pasto");
      toast("🍽️ Fatto! Restano " + state.wet.stock + " bustine"); confetti(); save(); renderAll();
    });
    $("#wet-add").onclick = () => { state.wet.stock += 24; award(5, "ha ricaricato le bustine umido", "📦"); unlock("scorte"); toast("📦 +24 bustine in scorta"); save(); renderAll(); };
    $("#kib-save").onclick = () => { state.kibble.gramsPerDay = L.clamp($("#kib-grams").value, 1, 2000); toast("🥣 Consumo aggiornato"); save(); renderCats(); };
    $("#kib-use").onclick = () => { state.kibble.stockKg = Math.max(0, L.round1(state.kibble.stockKg - .5)); save(); renderCats(); };
    $("#kib-add").onclick = () => { state.kibble.stockKg = L.round1(state.kibble.stockKg + 2); award(5, "ha ricaricato le crocchette", "📦"); unlock("scorte"); toast("🥣 +2 kg crocchette"); save(); renderAll(); };
    $("#water-done").onclick = doWater;
    $("#scoop-done").onclick = doScoop;
    $("#change-done").onclick = () => { state.litter.changeAt = Date.now(); state.litter.scoopAt = Date.now(); award(12, "ha cambiato completamente le lettiere", "✨"); toast("✨ Lettiere nuove di zecca"); confetti(); save(); renderAll(); };
    $$("#panel-cats [data-weight]").forEach(b => b.onclick = () => {
      const cat = state.cats.find(c => c.id === b.dataset.weight);
      const kg = parseFloat($("#w-" + cat.id).value);
      if (!(kg > 0)) { toast("Inserisci un peso valido"); return; }
      cat.weightKg = kg; cat.weights.push({ at: Date.now(), kg });
      award(6, "ha pesato " + cat.name + " (" + kg + " kg)", "⚖️");
      toast("⚖️ " + cat.name + ": " + kg + " kg registrato"); save(); renderAll();
    });
    $$("#panel-cats [data-vet]").forEach(b => b.onclick = () => vetModal(b.dataset.vet));
  }
  function vetModal(catId) {
    const cat = state.cats.find(c => c.id === catId), m = $("#modal");
    m.innerHTML = `<h2>🩺 ${esc(cat.name)} — visita o vaccino</h2>
      <label>Tipo</label><select id="vm-kind"><option value="vet">Visita veterinario</option><option value="vaccine">Vaccino</option></select>
      <label>Nome</label><input id="vm-name" placeholder="Es. Controllo annuale">
      <label>Data</label><input id="vm-date" type="date" value="${new Date().toISOString().slice(0, 10)}">
      <label>Richiamo / prossima (mesi, solo vaccini)</label><input id="vm-months" type="number" value="12" min="1" max="36">
      <div class="row" style="margin-top:18px"><button class="btn primary" id="vm-save">Salva</button><button class="btn" onclick="document.querySelector('#modal').close()">Annulla</button></div>`;
    m.showModal();
    $("#vm-save").onclick = () => {
      const name = $("#vm-name").value.trim() || "Controllo";
      const at = new Date($("#vm-date").value + "T12:00:00").getTime() || Date.now();
      if ($("#vm-kind").value === "vaccine")
        cat.vaccines.push({ name, at, nextAt: at + (parseInt($("#vm-months").value) || 12) * 30 * L.DAY });
      else cat.vet.push({ name, at, future: at > Date.now() });
      award(6, "ha registrato " + name + " per " + cat.name, "🩺");
      m.close(); toast("🩺 Registrato per " + cat.name); save(); renderAll();
    };
  }

  /* ---------- STOCKS + SHOPPING ---------- */
  function renderStocks() {
    $("#panel-stocks").innerHTML = `
    <div class="card"><h2>📦 Scorte casa</h2><p class="muted">Previsione esaurimento e avvisi prima che finiscano.</p>
      <div class="list">${state.stocks.map(s => {
        const st = L.stockStatus(s.qty, s.perDay, s.warnDays);
        return `<div class="item"><span style="font-size:24px">${s.emoji}</span>
          <div class="grow"><div class="t">${esc(s.name)}</div><div class="s">${s.qty} ${esc(s.unit)} · consumo ${s.perDay}/giorno</div>
          <div class="bar"><i class="${st.level === "ok" ? "" : st.level}" style="width:${Math.min(100, st.days / 30 * 100)}%"></i></div></div>
          <span class="chip ${st.level === "ok" ? "ok" : st.level}">${st.label}</span>
          <button class="btn small" data-stock-use="${s.id}" aria-label="Usa uno">−1</button>
          <button class="btn small cy" data-stock-add="${s.id}" aria-label="Aggiungi uno">+1</button></div>`;
      }).join("")}</div>
      <div class="form3" style="margin-top:12px">
        <input id="stock-name" placeholder="Nuova scorta (es. Sapone)">
        <input id="stock-qty" type="number" value="1" min="0" aria-label="Quantità">
        <button class="btn primary" id="stock-add">Aggiungi</button>
      </div>
    </div>
    <div class="card"><h2>🛒 Lista spesa condivisa</h2><p class="muted">Enzo e Alessia, stessa lista.</p>
      <div class="list">${state.shopping.map(i => `
        <div class="item" style="${i.done ? "opacity:.5" : ""}">
          <button class="btn small ${i.done ? "cy" : ""}" data-shop-toggle="${i.id}" aria-label="Segna fatto">${i.done ? "✓" : "○"}</button>
          <div class="grow"><div class="t" style="${i.done ? "text-decoration:line-through" : ""}">${esc(i.name)} ${i.qty > 1 ? "×" + i.qty : ""}</div>
          <div class="s">Aggiunto da ${esc(i.by)}</div></div>
          <button class="btn small" data-shop-del="${i.id}" aria-label="Elimina">✕</button>
        </div>`).join("") || '<p class="muted">Lista vuota. Casa fornita!</p>'}</div>
      <div class="form" style="margin-top:12px">
        <input id="shop-name" placeholder="Cosa serve?">
        <button class="btn primary" id="shop-add">Aggiungi</button>
      </div>
      <div class="row wrap" style="margin-top:10px">
        <button class="btn small" id="shop-low">➕ Aggiungi scorte in esaurimento</button>
        <button class="btn small" id="shop-clear">Pulisci completati</button>
      </div>
    </div>`;
    $$("#panel-stocks [data-stock-use]").forEach(b => b.onclick = () => { const s = state.stocks.find(x => x.id === b.dataset.stockUse); s.qty = Math.max(0, L.round1(s.qty - 1)); save(); renderStocks(); });
    $$("#panel-stocks [data-stock-add]").forEach(b => b.onclick = () => { const s = state.stocks.find(x => x.id === b.dataset.stockAdd); s.qty = L.round1(s.qty + 1); award(4, "ha ricaricato " + s.name, "📦"); unlock("scorte"); save(); renderAll(); });
    $("#stock-add").onclick = () => {
      const name = $("#stock-name").value.trim(); if (!name) return;
      state.stocks.push({ id: "s" + Date.now(), name, emoji: "📦", qty: Math.max(0, parseFloat($("#stock-qty").value) || 1), unit: "pz", perDay: .1, warnDays: 7 });
      award(4, "ha aggiunto la scorta " + name, "📦"); save(); renderAll();
    };
    $$("#panel-stocks [data-shop-toggle]").forEach(b => b.onclick = () => {
      const i = state.shopping.find(x => x.id === b.dataset.shopToggle);
      i.done = !i.done;
      if (i.done) { award(5, "ha comprato " + i.name, "🛒"); toast("🛒 Preso: " + i.name); }
      save(); renderAll();
    });
    $$("#panel-stocks [data-shop-del]").forEach(b => b.onclick = () => { state.shopping = state.shopping.filter(x => x.id !== b.dataset.shopDel); save(); renderStocks(); });
    $("#shop-add").onclick = () => {
      const name = $("#shop-name").value.trim(); if (!name) return;
      state.shopping.unshift({ id: "sh" + Date.now(), name, qty: 1, done: false, by: state.who });
      save(); renderStocks();
    };
    $("#shop-low").onclick = () => {
      let added = 0;
      state.stocks.forEach(s => {
        if (L.stockStatus(s.qty, s.perDay, s.warnDays).level !== "ok" && !state.shopping.some(i => i.name === s.name && !i.done)) {
          state.shopping.unshift({ id: "sh" + Date.now() + added, name: s.name, qty: 1, done: false, by: state.who }); added++;
        }
      });
      if (L.stockStatus(state.wet.stock, 2, 7).level !== "ok" && !state.shopping.some(i => i.name.includes("Bustine") && !i.done)) {
        state.shopping.unshift({ id: "sh" + Date.now() + "w", name: "Bustine umido (x24)", qty: 1, done: false, by: state.who }); added++;
      }
      toast(added ? "🛒 " + added + " voci aggiunte alla lista" : "✓ Nessuna scorta critica");
      save(); renderStocks();
    };
    $("#shop-clear").onclick = () => { state.shopping = state.shopping.filter(i => !i.done); save(); renderStocks(); };
  }

  /* ---------- MAINTENANCE + EXPENSES ---------- */
  function renderHomePlus() {
    const now = Date.now();
    const month = state.expenses.filter(e => new Date(e.at).getMonth() === new Date().getMonth() && new Date(e.at).getFullYear() === new Date().getFullYear());
    const total = month.reduce((a, e) => a + e.amount, 0);
    const byCat = {};
    month.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + e.amount);
    $("#panel-homeplus").innerHTML = `
    <div class="card"><h2>🛠️ Manutenzione e scadenze</h2><p class="muted">Filtri, batterie, antiparassitari: HAYU ricorda, voi toccate "Fatto".</p>
      <div class="list">${state.maintenance.slice().sort((a, b) => (a.lastAt + a.everyDays * L.DAY) - (b.lastAt + b.everyDays * L.DAY)).map(m => {
        const info = L.dueInfo(m.lastAt, m.everyDays, now);
        return `<div class="item"><span style="font-size:24px">${m.emoji}</span>
          <div class="grow"><div class="t">${esc(m.name)}</div><div class="s">Ogni ${m.everyDays} giorni · ultimo ${L.fmtDate(m.lastAt)}</div></div>
          ${dueChip(info)}<button class="btn small cy" data-maint="${m.id}">Fatto</button></div>`;
      }).join("")}</div>
      <div class="form3" style="margin-top:12px">
        <input id="maint-name" placeholder="Nuova manutenzione">
        <input id="maint-days" type="number" value="30" min="1" aria-label="Ogni quanti giorni">
        <button class="btn primary" id="maint-add">Aggiungi</button>
      </div>
    </div>
    <div class="card"><h2>💶 Spese casa</h2>
      <div class="row"><div class="big">€${total.toFixed(2)}</div><div class="muted">questo mese<br>${Object.entries(byCat).map(([k, v]) => esc(k) + " €" + v.toFixed(2)).join(" · ")}</div></div>
      <div class="list" style="margin-top:12px">${state.expenses.slice(0, 10).map(e => `
        <div class="item"><span style="font-size:20px">${e.cat === "Gatti" ? "🐱" : "🏠"}</span>
        <div class="grow"><div class="t">${esc(e.name)}</div><div class="s">${L.fmtDate(e.at)} · ${esc(e.cat)} · ${esc(e.by)}</div></div>
        <b>€${e.amount.toFixed(2)}</b></div>`).join("")}</div>
      <div class="form3" style="margin-top:12px">
        <input id="exp-name" placeholder="Spesa (es. Lettiera)">
        <input id="exp-amount" type="number" step="0.01" min="0" placeholder="€" aria-label="Importo">
        <button class="btn primary" id="exp-add">Aggiungi</button>
      </div>
      <label>Categoria</label>
      <select id="exp-cat"><option>Casa</option><option>Gatti</option><option>Spesa</option><option>Altro</option></select>
    </div>`;
    $$("#panel-homeplus [data-maint]").forEach(b => b.onclick = () => {
      const m = state.maintenance.find(x => x.id === b.dataset.maint);
      m.lastAt = Date.now(); award(10, "ha fatto: " + m.name, m.emoji);
      toast(m.emoji + " " + m.name + " fatto!"); confetti(); save(); renderAll();
    });
    $("#maint-add").onclick = () => {
      const name = $("#maint-name").value.trim(); if (!name) return;
      state.maintenance.push({ id: "m" + Date.now(), name, emoji: "🛠️", everyDays: Math.max(1, parseInt($("#maint-days").value) || 30), lastAt: Date.now() });
      save(); renderHomePlus();
    };
    $("#exp-add").onclick = () => {
      const name = $("#exp-name").value.trim(), amount = parseFloat($("#exp-amount").value);
      if (!name || !(amount > 0)) { toast("Nome e importo, grazie"); return; }
      state.expenses.unshift({ id: "e" + Date.now(), name, amount, at: Date.now(), cat: $("#exp-cat").value, by: state.who });
      award(3, "ha registrato la spesa " + name, "💶");
      toast("💶 Spesa registrata: €" + amount.toFixed(2)); save(); renderAll();
    };
  }

  /* ---------- PROFILE / GAME ---------- */
  function renderMe() {
    const lvl = L.levelFor(state.points);
    const streak = L.streakFromDays(state.careDays, todayKey());
    $("#panel-me").innerHTML = `
    <div class="card">
      <div class="cat-hero"><div class="cat-face">${state.who === "Enzo" ? "🧑‍🚀" : "👩‍🚀"}</div>
      <div><h2>${esc(state.who)} & ${state.who === "Enzo" ? "Alessia" : "Enzo"}</h2>
      <div class="muted">Squadra Haku + Yumi · Livello ${lvl.level}</div></div></div>
      <div class="bar" style="margin-top:14px"><i style="width:${lvl.progress * 100}%"></i></div>
      <div class="muted">${state.points} punti${lvl.nextAt ? " · prossimo livello a " + lvl.nextAt : " · livello massimo!"}</div>
      <div class="kpis" style="margin-top:14px">
        <div class="card kpi" style="margin:0"><div class="v">🔥 ${streak}</div><div class="l">Serie giorni</div></div>
        <div class="card kpi" style="margin:0"><div class="v">🏅 ${state.badges.length}/${window.HAYU_BADGES.length}</div><div class="l">Badge</div></div>
        <div class="card kpi" style="margin:0"><div class="v">⚡ ${L.energyScore(state.devices)}</div><div class="l">Energia casa</div></div>
      </div>
    </div>
    <div class="card"><h2>🏅 Badge</h2>
      <div class="badges">${window.HAYU_BADGES.map(b => `
        <div class="badge ${state.badges.includes(b.id) ? "got" : ""}" title="${esc(b.desc)}">
          <span class="ic">${b.icon}</span><div class="nm">${esc(b.name)}</div>
        </div>`).join("")}</div>
      <p class="muted">Pasti, acqua, lettiere, scene eco e lavoro di squadra fanno salire il livello.</p>
    </div>
    <div class="card"><h2>🔔 Notifiche</h2>
      <p class="muted">Promemoria per pasti 08:00/17:00, acqua, lettiere e manutenzioni. Installa HAYU sulla Home per le push anche ad app chiusa (iPhone iOS 16.4+).</p>
      <div class="row wrap">
        <button class="btn primary" id="notify-on">Attiva notifiche</button>
        <button class="btn" id="notify-test">Prova</button>
      </div>
      <p class="muted" id="notify-status">${"Notification" in window ? "Permesso attuale: " + Notification.permission : "Non supportate qui"}</p>
    </div>
    <div class="card"><h2>⚙️ Dati</h2>
      <p class="muted">I dati esempio sono tutti modificabili. I dati restano su questo telefono; la sincronizzazione in tempo reale tra i vostri telefoni è il prossimo passo.</p>
      <div class="row wrap">
        <button class="btn" id="export">⬇️ Esporta backup</button>
        <button class="btn" id="reset">↺ Ripristina esempi</button>
      </div>
    </div>
    <div class="card"><h2>📜 Registro attività</h2><div class="list">
      ${state.activity.slice(0, 14).map(a => `<div class="item"><span style="font-size:19px">${a.icon}</span>
        <div class="grow"><div class="t">${esc(a.who)} ${esc(a.text)}</div>
        <div class="s">${new Date(a.at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div></div></div>`).join("")}
    </div></div>`;
    $("#notify-on").onclick = async () => {
      try {
        const r = await HayuNotify.enable(tasksForPush());
        $("#notify-status").textContent = r.push ? "✅ Push attive anche ad app chiusa" : "✅ Notifiche locali attive (push server non raggiungibile)";
        HayuNotify.localTest(); toast("🔔 Notifiche attive");
      } catch (e) { toast("⚠️ " + e.message); }
    };
    $("#notify-test").onclick = () => HayuNotify.localTest();
    $("#export").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
      a.download = "hayu-backup.json"; a.click(); URL.revokeObjectURL(a.href);
    };
    $("#reset").onclick = () => {
      if (!confirm("Ripristinare i dati esempio? I dati attuali verranno sostituiti.")) return;
      state = JSON.parse(JSON.stringify(window.HAYU_SEED)); save(); renderAll(); toast("↺ Dati esempio ripristinati");
    };
  }

  function renderAll() { renderHome(); renderCats(); renderStocks(); renderHomePlus(); renderMe(); syncWho(); }
  function syncWho() {
    $("#who-enzo").classList.toggle("on", state.who === "Enzo");
    $("#who-alessia").classList.toggle("on", state.who === "Alessia");
  }
  $("#who-enzo").onclick = () => { state.who = "Enzo"; save(); renderAll(); toast("🧑‍🚀 Ciao Enzo"); };
  $("#who-alessia").onclick = () => { state.who = "Alessia"; save(); renderAll(); toast("👩‍🚀 Ciao Alessia"); };

  /* ---------- SWIPE TABS (reactive pill during drag) ---------- */
  const track = $("#track"), viewport = $("#viewport"), pill = $("#nav-pill"), buttons = $$("#tabbar button");
  function layoutPill(progress) {
    const bar = $("#tabbar").getBoundingClientRect(), btn = buttons[0].getBoundingClientRect();
    const w = btn.width;
    pill.style.width = w + "px";
    pill.style.left = (7 + progress * w) + "px";
    buttons.forEach((b, i) => b.classList.toggle("on", Math.round(progress) === i));
  }
  function setTab(i, animate) {
    tab = Math.max(0, Math.min(4, i));
    track.style.transition = animate === false ? "none" : "transform .42s cubic-bezier(.22,1,.3,1)";
    track.style.transform = "translateX(" + (-tab * 100) + "%)";
    layoutPill(tab);
  }
  buttons.forEach(b => b.onclick = () => setTab(parseInt(b.dataset.tab)));
  let drag = null;
  viewport.addEventListener("pointerdown", e => {
    if (e.target.closest("button,input,select,textarea,dialog,#house")) return;
    drag = { x: e.clientX, y: e.clientY, lock: null, dx: 0 };
  });
  viewport.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.lock && Math.hypot(dx, dy) > 12) drag.lock = Math.abs(dx) > Math.abs(dy) * 1.4 ? "x" : "y";
    if (drag.lock !== "x") return;
    drag.dx = dx;
    const w = viewport.clientWidth;
    let p = tab - dx / w;
    if (p < 0) p = p * .35; if (p > 4) p = 4 + (p - 4) * .35;
    track.style.transition = "none";
    track.style.transform = "translateX(" + (-p * 100) + "%)";
    layoutPill(Math.max(0, Math.min(4, p)));
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.lock === "x") {
      const w = viewport.clientWidth;
      setTab(tab + (drag.dx < -w * .18 ? 1 : drag.dx > w * .18 ? -1 : 0));
    }
    drag = null;
  };
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  addEventListener("resize", () => layoutPill(tab));
  addEventListener("keydown", e => {
    if (e.key === "ArrowRight") setTab(tab + 1);
    if (e.key === "ArrowLeft") setTab(tab - 1);
  });

  /* ---------- BOOT: chunked preload, no freeze ---------- */
  async function boot() {
    const steps = [
      ["Avvio sistemi…", () => renderHome()],
      ["Haku e Yumi…", () => renderCats()],
      ["Scorte e spesa…", () => renderStocks()],
      ["Casa e manutenzione…", () => renderHomePlus()],
      ["Badge e squadra…", () => { renderMe(); syncWho(); setTab(0, false); }]
    ];
    for (let i = 0; i < steps.length; i++) {
      $("#loader-text").textContent = steps[i][0];
      $("#loader-fill").style.width = ((i + 1) / steps.length * 100) + "%";
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
      steps[i][1]();
    }
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    syncPush();
    setTimeout(() => $("#loader").classList.add("done"), 220);
  }
  boot();
})();
