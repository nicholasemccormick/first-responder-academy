# First Responder Academy — MVP Preview (live demo)

A working preview of the platform, with the AI oral board as the flagship.
A candidate sits a full timed mock board, then gets a scored, answer-by-answer
report: overall grade, communication & delivery (filler words + pauses),
values & character, time management, and per-question coaching.

The scoring runs through a serverless function so the API key stays
server-side, never in the browser. If no key is configured yet, the report
falls back to a representative sample so the link always works for a reviewer.

## Put it on a public link (Vercel — ~3 minutes)

1. Push this folder to a new GitHub repo:
   ```
   git init
   git add .
   git commit -m "First Responder Academy — MVP preview"
   git branch -M main
   git remote add origin https://github.com/nicholasemccormick/first-responder-academy.git
   git push -u origin main
   ```
2. At vercel.com → Add New → Project → import that repo.
   Framework preset auto-detects as **Vite**. Click Deploy.
3. Vercel gives you a URL like `first-responder-academy.vercel.app`.
   That is the link to send.
4. (Optional, for live AI scoring) In Vercel:
   Settings → Environment Variables → add `ANTHROPIC_API_KEY`, then redeploy.
   Without it, the demo uses the built-in sample report — still fully clickable.

## Run locally
```
npm install
npm run dev
```
Local dev doesn't run the serverless function, so the board uses the sample
report. That's expected.

## Structure
- `src/FirstResponderAcademy.jsx` — the app (UI + scoring logic)
- `src/main.jsx` — React entry point
- `api/score.js` — serverless proxy to Anthropic (keeps the key secret)
- `index.html`, `vite.config.js`, `package.json` — build setup

## Notes for the build conversation
This preview is the Phase-1 MVP direction: oral board flagship with the full
scored report, NREMT-style testing, progress tracking. Video response
analysis (eye contact, confidence, professionalism) is staged for a later
phase, on top of this same report framework.
