/* HAYU seed data — editable examples. */
(function () {
  "use strict";
  const now = Date.now(), D = 86400000;
  window.HAYU_SEED = {
    version: 1, who: "Enzo", points: 240, badges: ["primo-pasto"],
    cats: [
      { id: "haku", name: "Haku", emoji: "🐈", color: "#22d3ee", age: "4 anni", weightKg: 4.6,
        weights: [{ at: now - 90 * D, kg: 4.4 }, { at: now - 60 * D, kg: 4.5 }, { at: now - 30 * D, kg: 4.55 }, { at: now - 7 * D, kg: 4.6 }],
        vaccines: [{ name: "Trivalente", at: now - 200 * D, nextAt: now + 165 * D }, { name: "Antirabbica", at: now - 200 * D, nextAt: now + 165 * D }],
        vet: [{ name: "Controllo annuale", at: now - 200 * D }, { name: "Prossimo controllo", at: now + 165 * D, future: true }],
        notes: "AirTag sul collare. Indoor, niente giardino." },
      { id: "yumi", name: "Yumi", emoji: "🐈‍⬛", color: "#a78bfa", age: "1 anno", weightKg: 3.4,
        weights: [{ at: now - 90 * D, kg: 2.8 }, { at: now - 60 * D, kg: 3.1 }, { at: now - 30 * D, kg: 3.3 }, { at: now - 7 * D, kg: 3.4 }],
        vaccines: [{ name: "Trivalente", at: now - 120 * D, nextAt: now + 245 * D }],
        vet: [{ name: "Sterilizzazione + controllo", at: now - 120 * D }],
        notes: "Tuxedo, ama il riporto col peluche." }
    ],
    wet: { stock: 24, perDay: 2, log: [] },
    kibble: { stockKg: 3.2, gramsPerDay: 90 },
    water: { lastAt: now - 1 * D, intervalDays: 2 },
    litter: { scoopAt: now - 1 * D, scoopEvery: 1.5, changeAt: now - 2 * D, changeEvery: 2.5 },
    stocks: [
      { id: "s1", name: "Lettiera", emoji: "🪣", qty: 2, unit: "sacchi", perDay: 0.14, warnDays: 10 },
      { id: "s2", name: "Detersivo piatti", emoji: "🧴", qty: 1, unit: "flaconi", perDay: 0.03, warnDays: 14 },
      { id: "s3", name: "Carta igienica", emoji: "🧻", qty: 12, unit: "rotoli", perDay: 0.5, warnDays: 7 },
      { id: "s4", name: "Sacchetti lettiera", emoji: "🛍️", qty: 30, unit: "pz", perDay: 1, warnDays: 7 },
      { id: "s5", name: "Caffè", emoji: "☕", qty: 500, unit: "g", perDay: 30, warnDays: 7 }
    ],
    shopping: [
      { id: "sh1", name: "Bustine umido (x24)", qty: 1, done: false, by: "Alessia" },
      { id: "sh2", name: "Lettiera agglomerante", qty: 1, done: false, by: "Enzo" }
    ],
    expenses: [
      { id: "e1", name: "Umido + crocchette", amount: 42.9, at: now - 6 * D, cat: "Gatti", by: "Enzo" },
      { id: "e2", name: "Spesa Continente", amount: 68.35, at: now - 3 * D, cat: "Casa", by: "Alessia" },
      { id: "e3", name: "Veterinario Yumi", amount: 55, at: now - 20 * D, cat: "Gatti", by: "Enzo" }
    ],
    maintenance: [
      { id: "m1", name: "Filtro fontanella gatti", emoji: "💧", everyDays: 30, lastAt: now - 22 * D },
      { id: "m2", name: "Batterie sensori Tapo", emoji: "🔋", everyDays: 180, lastAt: now - 90 * D },
      { id: "m3", name: "Filtro aspirapolvere robot", emoji: "🤖", everyDays: 60, lastAt: now - 45 * D },
      { id: "m4", name: "Antiparassitario Haku + Yumi", emoji: "🛡️", everyDays: 30, lastAt: now - 26 * D },
      { id: "m5", name: "Pulizia filtri AC", emoji: "❄️", everyDays: 90, lastAt: now - 70 * D }
    ],
    devices: {
      lampLiving: { name: "Lampada salotto", room: "Salotto", on: true, watts: 12, kind: "lamp" },
      lampKitchen: { name: "Lampada cucina", room: "Cucina", on: false, watts: 10, kind: "lamp" },
      lampBed: { name: "Lampada camera", room: "Camera", on: false, watts: 8, kind: "lamp" },
      tv: { name: "TV TCL 65\"", room: "Salotto", on: false, watts: 110, kind: "tv" },
      curtains: { name: "Tende oscuranti", room: "Salotto", on: "open", watts: 2, kind: "curtains" },
      vacuum: { name: "Robot aspirapolvere", room: "Salotto", on: false, watts: 40, kind: "vacuum" },
      doorbell: { name: "Campanello Tapo", room: "Ingresso", on: true, watts: 3, kind: "doorbell" },
      speaker: { name: "JBL Authentics", room: "Salotto", on: false, watts: 25, kind: "speaker" }
    },
    activity: [
      { at: now - 3600000, who: "Alessia", text: "ha dato l'umido delle 08:00", icon: "🍽️" },
      { at: now - 5 * 3600000, who: "Enzo", text: "ha pulito le lettiere", icon: "🪣" }
    ],
    careDays: []
  };
  window.HAYU_BADGES = [
    { id: "primo-pasto", icon: "🍽️", name: "Primo pasto", desc: "Registra un pasto umido" },
    { id: "streak-3", icon: "🔥", name: "Serie di 3", desc: "Cure per 3 giorni di fila" },
    { id: "streak-7", icon: "⚡", name: "Settimana perfetta", desc: "Cure per 7 giorni di fila" },
    { id: "acqua-10", icon: "💧", name: "Acqua fresca", desc: "Cambia l'acqua 10 volte" },
    { id: "eco", icon: "🌙", name: "Eco notte", desc: "Attiva la scena Buonanotte" },
    { id: "cinema", icon: "🎬", name: "Serata cinema", desc: "Attiva la scena Cinema" },
    { id: "scorte", icon: "📦", name: "Magazziniere", desc: "Ricarica una scorta" },
    { id: "duo", icon: "💜", name: "Squadra", desc: "Enzo e Alessia attivi lo stesso giorno" }
  ];
})();
