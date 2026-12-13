# HAYU 🐱🏠

**Haku + Yumi — centro di controllo cyberpunk per gatti e casa.**

PWA installabile, dark glassmorphism neon viola/ciano, casa 3D isometrica interattiva, gamification completa. Zero dipendenze frontend.

## Funzioni

- **Casa 3D**: diorama isometrico animato (Haku sul divano, Yumi in esplorazione, giorno/notte). Lampade, TV, tende, robot aspirapolvere, campanello e speaker **cliccabili** con glow e stato persistente. Scene **Mattina / Cinema / Buonanotte** con punteggio energia. Layer dispositivi astratto e simulato, pronto per Alexa/Tapo/TV veri.
- **Gatti**: peso con grafico, vaccini e visite vet con richiami; umido 2 bustine/giorno (mezza ciascuno 08:00 e 17:00) con scorte, previsione esaurimento e anti-doppio-registro; crocchette con consumo stimato; acqua ogni 2 giorni; lettiere pulizia 1–2 giorni / cambio completo 2–3 giorni.
- **Casa**: scorte con avvisi, lista spesa condivisa Enzo/Alessia, spese mensili per categoria, manutenzione e scadenze (filtri, batterie, antiparassitari).
- **Gioco**: punti, livelli, streak cure, 8 badge, confetti, registro attività chi-ha-fatto-cosa.
- **Notifiche**: Web Push via Vercel serverless + Blob (pasti, acqua, lettiere, manutenzioni), fallback locale.
- Swipe tra tab con pill reattiva durante il trascinamento, loading screen con precaricamento a blocchi, offline via service worker, reduced-motion rispettato.

## Sviluppo

```bash
npm test          # test logici + push
npm run dev       # http://localhost:8000
```

## Deploy Vercel

Importa la repo su Vercel (framework: Other, output: root). Per le push servono le env `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET` e uno store Vercel Blob collegato (`BLOB_READ_WRITE_TOKEN`); uno scheduler deve chiamare `POST /api/push/send-due` con header `x-hayu-secret`.

## Note oneste

- Dati esempio modificabili, salvati sul dispositivo (`localStorage`); sincronizzazione realtime tra telefoni: prossimo passo.
- Dispositivi casa simulati: nessun controllo reale dichiarato finché non colleghiamo Alexa/Tapo/TV.
