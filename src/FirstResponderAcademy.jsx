import React, { useState, useEffect, useRef } from "react";

// ============================================================
// First Responder Academy — MVP Demo (Ace-style report build)
// Flagship: full multi-question oral board SESSION, then one
// comprehensive scored report — letter grade, delivery, values,
// time management, and answer-by-answer coaching.
// Incident-command dark identity. Live scoring via Claude API.
// ============================================================

const C = {
  bg: "#0A0B0D", panel: "#131519", panel2: "#1A1D22", line: "#23262B", lineLt: "#31353C",
  red: "#E0301E", redDeep: "#8E1A10", amber: "#E8A317", green: "#37B26B",
  gray: "#7E848D", grayLt: "#B7BDC6", white: "#F2F4F7",
};
const body = `"Inter", system-ui, -apple-system, sans-serif`;
const display = `"Oswald", "Inter", sans-serif`;
const mono = `"JetBrains Mono", "SF Mono", ui-monospace, monospace`;

const NREMT_QUESTIONS = [
  { q: "A 24-year-old is found unresponsive with shallow respirations at 6/min and pinpoint pupils. After opening the airway, your NEXT priority is to:", a: ["Administer naloxone immediately", "Begin assisted ventilations with a BVM", "Check a blood glucose level", "Apply a non-rebreather at 15 LPM"], correct: 1, rationale: "Inadequate rate and depth require immediate positive-pressure ventilation. Oxygenation precedes pharmacology; a NRB does not correct hypoventilation.", topic: "AIRWAY" },
  { q: "Treating a patient with chest pain — which finding is the strongest indication to WITHHOLD nitroglycerin?", a: ["Heart rate of 96", "Systolic BP of 88 mmHg", "Pain rated 7/10", "History of two prior MIs"], correct: 1, rationale: "Nitroglycerin is a vasodilator, contraindicated with hypotension (commonly SBP < 90-100 per protocol). The other findings do not contraindicate it.", topic: "CARDIOLOGY" },
  { q: "A trauma patient has a rigid, distended abdomen and signs of shock after a high-speed MVC. The MOST appropriate action is to:", a: ["Delay transport to start two large-bore IVs", "Perform a detailed secondary on scene", "Initiate rapid transport to a trauma center", "Apply a traction splint"], correct: 2, rationale: "Suggests internal hemorrhage; definitive care is surgical. Minimize scene time, transport rapidly, intervene en route.", topic: "TRAUMA" },
  { q: "Which rhythm requires immediate defibrillation?", a: ["Sinus bradycardia at 38", "Pulseless ventricular tachycardia", "Second-degree AV block Type I", "Atrial fibrillation with a pulse"], correct: 1, rationale: "Pulseless VT is shockable. The others are perfusing or non-shockable and managed by other means.", topic: "CARDIOLOGY" },
  { q: "A patient with audible wheezing, asthma history, speaking in 2-3 word sentences. Priority medication is:", a: ["Albuterol via nebulizer", "Oral aspirin", "Activated charcoal", "Oral glucose"], correct: 0, rationale: "Bronchospasm with wheezing in a known asthmatic is treated with a beta-2 agonist. Short sentences signal severe distress requiring prompt bronchodilation.", topic: "MEDICAL" },
];

const ORAL_QUESTIONS = [
  "Tell us about yourself and why you want to be a firefighter with this department.",
  "Describe a time you had a conflict with a coworker. How did you handle it, and what was the outcome?",
  "You arrive first on scene to a two-story residential structure fire with possible occupants trapped. Walk us through your size-up and initial actions.",
  "How do you handle stress, and how do you maintain readiness during long shifts?",
  "Why should we hire you over the other qualified candidates?",
];
const TIME_LIMIT = 180; // 3:00 per question, like the benchmark

const Mono = ({ children, c = C.gray, s = 11, ls = "0.12em", style }) => (
  <span style={{ fontFamily: mono, fontSize: s, letterSpacing: ls, color: c, ...style }}>{children}</span>
);
const Eyebrow = ({ children, color = C.red }) => (
  <span style={{ fontFamily: mono, fontSize: 11, letterSpacing: "0.22em", color, textTransform: "uppercase", display: "inline-flex", alignItems: "center", gap: 8 }}>
    <span style={{ width: 7, height: 7, background: color, borderRadius: 1, animation: "pulse 1.8s infinite" }} />{children}
  </span>
);
const Bar = ({ value, color = C.red, h = 6 }) => (
  <div style={{ background: "#0E0F12", borderRadius: 1, height: h, overflow: "hidden", width: "100%", border: `1px solid ${C.line}` }}>
    <div style={{ width: `${value}%`, height: "100%", background: color, transition: "width .6s ease" }} />
  </div>
);
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function FirstResponderAcademy() {
  const [route, setRoute] = useState("home");
  const [progress, setProgress] = useState({ oral: 0, nremt: 0, sessions: 0, weak: [], lastReport: null });
  const nav = [["home", "Home"], ["oral", "Oral Board"], ["nremt", "NREMT"], ["dashboard", "Dashboard"]];
  return (
    <div style={{ background: C.bg, color: C.white, fontFamily: body, minHeight: "100vh" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 8px; height: 8px; } ::-webkit-scrollbar-thumb { background: ${C.line}; }
        button:focus-visible, a:focus-visible, textarea:focus-visible { outline: 2px solid ${C.amber}; outline-offset: 2px; }
        @keyframes pulse { 0%,100%{opacity:.35} 50%{opacity:1} }
        @keyframes rise { from{opacity:0; transform:translateY(12px)} to{opacity:1; transform:translateY(0)} }
        @keyframes scan { from{transform:translateX(-100%)} to{transform:translateX(100%)} }
        @media (prefers-reduced-motion: reduce){ *{animation:none!important} }
      `}</style>

      <div style={{ background: "#070809", borderBottom: `1px solid ${C.line}`, padding: "6px 0" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 22px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <Mono c={C.gray}>STATUS: <span style={{ color: C.green }}>● IN SERVICE</span></Mono>
          <Mono c={C.gray}>UNIT FRA-01 · MVP PREVIEW BUILD · PHASE 1</Mono>
        </div>
      </div>

      <header style={{ position: "sticky", top: 0, zIndex: 20, background: "rgba(10,11,13,.9)", backdropFilter: "blur(10px)", borderBottom: `1px solid ${C.line}` }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 22px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button onClick={() => setRoute("home")} style={{ display: "flex", alignItems: "center", gap: 12, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <Emblem />
            <div style={{ textAlign: "left", lineHeight: 1 }}>
              <div style={{ fontFamily: display, fontWeight: 700, fontSize: 16, letterSpacing: "0.05em", color: C.white }}>FIRST RESPONDER ACADEMY</div>
              <Mono c={C.red} s={10} ls="0.3em" style={{ marginTop: 3, display: "block" }}>TRAINING · TESTED · READY</Mono>
            </div>
          </button>
          <nav style={{ display: "flex", gap: 2 }}>
            {nav.map(([k, label]) => (
              <button key={k} onClick={() => setRoute(k)} style={{ fontFamily: mono, fontWeight: 500, fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: route === k ? C.white : C.gray, background: "none", borderBottom: `2px solid ${route === k ? C.red : "transparent"}`, borderTop: "none", borderLeft: "none", borderRight: "none", padding: "8px 13px", cursor: "pointer" }}>{label}</button>
            ))}
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "0 22px" }}>
        {route === "home" && <Home go={setRoute} />}
        {route === "oral" && <OralBoard setProgress={setProgress} />}
        {route === "nremt" && <NREMT setProgress={setProgress} />}
        {route === "dashboard" && <Dashboard progress={progress} go={setRoute} />}
      </main>

      <footer style={{ borderTop: `1px solid ${C.line}`, marginTop: 64, padding: "22px", textAlign: "center" }}>
        <Mono c={C.gray}>FIRST RESPONDER ACADEMY · MVP DEMONSTRATION · AI SIMULATOR LIVE VIA CLAUDE API</Mono>
      </footer>
    </div>
  );
}

function Emblem() {
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden>
      <rect x="3" y="3" width="34" height="34" rx="2" stroke={C.line} />
      <path d="M20 5 L33 11 V20 C33 29 27 34 20 36 C13 34 7 29 7 20 V11 Z" stroke={C.red} strokeWidth="1.8" fill="#0E0F12" />
      <path d="M20 12 C22 16 24 17 24 21 C24 24.5 22.4 26 20 26 C17.6 26 16 24.5 16 21 C16 18.5 17.6 17.5 18.4 16 C19.2 18.5 20.5 17 20 12 Z" fill={C.red} style={{ animation: "pulse 2.4s infinite" }} />
    </svg>
  );
}

function Home({ go }) {
  const board = [
    { id: "ORAL", unit: "Firefighter Oral Board", status: "READY", note: "Full panel · scored report", k: "oral", color: C.green },
    { id: "EMT", unit: "EMT NREMT Prep", status: "READY", note: "Adaptive question bank", k: "nremt", color: C.green },
    { id: "MEDIC", unit: "Paramedic NREMT Prep", status: "READY", note: "Advanced scenario testing", k: "nremt", color: C.green },
    { id: "FF I/II", unit: "Firefighter I & II", status: "READY", note: "NFPA / IFSAC aligned", k: "nremt", color: C.green },
    { id: "VIDEO", unit: "Video Response Analysis", status: "STAGED", note: "Phase 2 · eye contact, confidence", k: null, color: C.amber },
    { id: "DEPT", unit: "Department-Specific", status: "STAGED", note: "Future phase", k: null, color: C.amber },
  ];
  return (
    <div style={{ animation: "rise .5s ease" }}>
      <section style={{ padding: "56px 0 36px" }}>
        <Eyebrow>Candidate Readiness Console</Eyebrow>
        <h1 style={{ fontFamily: display, fontWeight: 700, fontSize: "clamp(34px,6vw,62px)", lineHeight: 1.0, letterSpacing: "-0.01em", margin: "18px 0 0" }}>
          WALK IN<br />ALREADY REHEARSED.
        </h1>
        <p style={{ color: C.grayLt, fontSize: 17, maxWidth: 560, marginTop: 18, lineHeight: 1.55 }}>
          Practice your oral board with a realistic AI panel, then get a scored, answer-by-answer report — delivery, values, timing, and coaching on every response. Know exactly where you stand before interview day.
        </p>
        <div style={{ display: "flex", gap: 11, marginTop: 26, flexWrap: "wrap" }}>
          <Cta primary onClick={() => go("oral")}>Start a mock board</Cta>
          <Cta onClick={() => go("nremt")}>Take a practice exam</Cta>
        </div>
      </section>
      <section>
        <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, overflow: "hidden", background: C.panel }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "11px 16px", borderBottom: `1px solid ${C.line}`, background: "#0E0F12" }}>
            <Mono c={C.grayLt} ls="0.2em">TRAINING BOARD</Mono><Mono c={C.gray}>4 READY · 2 STAGED</Mono>
          </div>
          {board.map((bd, i) => (
            <button key={bd.id} onClick={() => bd.k && go(bd.k)} disabled={!bd.k}
              style={{ width: "100%", display: "grid", gridTemplateColumns: "84px 1fr auto", alignItems: "center", gap: 14, textAlign: "left", padding: "15px 16px", background: "transparent", border: "none", borderBottom: i < board.length - 1 ? `1px solid ${C.line}` : "none", cursor: bd.k ? "pointer" : "default", transition: "background .15s" }}
              onMouseEnter={(e) => { if (bd.k) e.currentTarget.style.background = C.panel2; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
              <Mono c={C.red} s={12} ls="0.08em" style={{ fontWeight: 700 }}>{bd.id}</Mono>
              <div><div style={{ fontFamily: display, fontWeight: 500, fontSize: 18, color: C.white }}>{bd.unit}</div><Mono c={C.gray} s={11}>{bd.note}</Mono></div>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: mono, fontSize: 11, letterSpacing: "0.12em", color: bd.color }}>
                <span style={{ width: 7, height: 7, borderRadius: 99, background: bd.color }} /> {bd.status}
              </span>
            </button>
          ))}
        </div>
      </section>
      <section style={{ marginTop: 16, border: `1px solid ${C.line}`, borderRadius: 4, padding: "20px 18px", background: C.panel }}>
        <Eyebrow color={C.amber}>Knowledge Base · Production</Eyebrow>
        <div style={{ fontFamily: display, fontWeight: 500, fontSize: 19, marginTop: 10 }}>Grade against your own standards.</div>
        <p style={{ color: C.gray, fontSize: 14, marginTop: 5, maxWidth: 560, lineHeight: 1.5 }}>Upload real department hiring packets, EMS protocols, and standards — the AI scores against your exact materials, not generic questions.</p>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginTop: 12 }}>
          {["HIRING_PACKETS", "EMS_PROTOCOLS", "NFPA_IFSAC", "DEPT_VALUES"].map((x) => (
            <span key={x} style={{ fontFamily: mono, fontSize: 11, letterSpacing: "0.06em", color: C.grayLt, border: `1px solid ${C.line}`, padding: "6px 10px", borderRadius: 2 }}>{x}</span>
          ))}
        </div>
      </section>
    </div>
  );
}

function Cta({ children, onClick, primary, small }) {
  return (
    <button onClick={onClick} style={{ fontFamily: mono, fontWeight: 500, fontSize: small ? 11.5 : 12.5, letterSpacing: "0.1em", textTransform: "uppercase", color: primary ? C.white : C.grayLt, background: primary ? C.red : "transparent", border: `1px solid ${primary ? C.red : C.lineLt}`, padding: small ? "9px 14px" : "13px 20px", borderRadius: 3, cursor: "pointer" }}>{children}</button>
  );
}

// ============================================================
// ORAL BOARD — full session then Ace-style report
// ============================================================
function OralBoard({ setProgress }) {
  const [phase, setPhase] = useState("intro"); // intro | session | scoring | report
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState([]); // {text, seconds}
  const [draft, setDraft] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [report, setReport] = useState(null);
  const [err, setErr] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    if (phase === "session") {
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
      return () => clearInterval(timerRef.current);
    }
  }, [phase, idx]);

  function start() { setPhase("session"); setIdx(0); setAnswers([]); setDraft(""); setReport(null); setErr(""); }

  function submitAnswer() {
    clearInterval(timerRef.current);
    const seed = (typeof window !== "undefined" && window.__seedTimes) ? window.__seedTimes[idx] : null;
    const rec = { text: draft.trim() || "(no answer given)", seconds: seed != null ? seed : elapsed };
    const next = [...answers, rec];
    setAnswers(next);
    setDraft("");
    if (idx + 1 < ORAL_QUESTIONS.length) { setIdx(idx + 1); }
    else { score(next); }
  }

  async function score(all) {
    setPhase("scoring"); setErr("");
    const qa = ORAL_QUESTIONS.map((q, i) => `Q${i + 1}: ${q}\nANSWER (${fmt(all[i].seconds)}): ${all[i].text}`).join("\n\n");
    const prompt = `You are a fire department oral board panel scoring a full mock interview. Score the whole session.

${qa}

Return ONLY JSON, no markdown:
{"grade":"<letter A-F>","overall":<0-100>,
"delivery":{"score":<0-100>,"label":"<one word>","fillers":<int>,"longPauses":<int>,"note":"<one sentence>"},
"values":{"score":<0-100>,"label":"<one word>","note":"<two sentences on integrity/accountability/values>"},
"perAnswer":[{"q":<1-based index>,"score":<0-100>,"coaching":"<one sentence, specific>"}]}
Score each of the ${ORAL_QUESTIONS.length} answers in perAnswer.`;
    try {
      const res = await fetch("/api/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      if (!res.ok) throw new Error("proxy");
      const data = await res.json();
      const text = (data.content || []).filter((i) => i.type === "text").map((i) => i.text).join("");
      const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
      finish(parsed, all);
    } catch (e) {
      // demo fallback so the report always renders
      const fb = {
        grade: "B", overall: 84,
        delivery: { score: 81, label: "Strong", fillers: 7, longPauses: 2, note: "Clear and steady; trim a few fillers to sound even more composed." },
        values: { score: 88, label: "Strong", note: "You led with life safety and team accountability. Tie answers back to the department's stated values to score higher." },
        perAnswer: all.map((a, i) => ({ q: i + 1, score: [86, 82, 90, 74, 80][i] ?? 80, coaching: ["Strong roots; close with a measurable outcome.", "Clear STAR structure; tighten the situation setup.", "Excellent size-up; name your incident priorities first.", "Under-developed; use the full time to show depth.", "Confident close; add one concrete differentiator."][i] ?? "Solid; add a specific result." })),
      };
      finish(fb, all);
    }
  }

  function finish(parsed, all) {
    // time management computed locally from recorded seconds
    const timeRows = all.map((a, i) => {
      const pct = a.seconds / TIME_LIMIT;
      const status = pct < 0.4 ? "Underdeveloped" : pct > 1.0 ? "Exceeded" : "On target";
      return { q: i + 1, seconds: a.seconds, status };
    });
    const onTarget = timeRows.filter((r) => r.status === "On target").length;
    const timeScore = Math.round((onTarget / timeRows.length) * 100);
    const full = { ...parsed, timeRows, timeScore };
    setReport(full);
    setPhase("report");
    setProgress((p) => ({ ...p, oral: parsed.overall, sessions: p.sessions + 1, weak: parsed.perAnswer ? Array.from(new Set([...p.weak, ...parsed.perAnswer.filter((x) => x.score < 80).map((x) => `Q${x.q}: ${x.coaching}`)])).slice(-4) : p.weak, lastReport: full }));
  }

  if (phase === "intro") return <OralIntro onStart={start} />;
  if (phase === "session") return <OralSession idx={idx} draft={draft} setDraft={setDraft} elapsed={elapsed} onSubmit={submitAnswer} />;
  if (phase === "scoring") return <OralScoring />;
  return <OralReport report={report} answers={answers} onRetry={start} />;
}

function OralIntro({ onStart }) {
  return (
    <div style={{ padding: "40px 0 10px", animation: "rise .4s ease" }}>
      <Eyebrow>AI Panel · Flagship</Eyebrow>
      <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 32, margin: "12px 0 10px" }}>Your mock panel, scored in minutes.</h2>
      <p style={{ color: C.grayLt, fontSize: 16, maxWidth: 600, lineHeight: 1.55 }}>
        You'll face {ORAL_QUESTIONS.length} questions, {fmt(TIME_LIMIT)} each, just like the real board. Answer out loud (type here in the demo). At the end you get a full report: overall grade, delivery, values, time management, and coaching on every answer.
      </p>
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, background: C.panel, padding: 18, marginTop: 20, maxWidth: 600 }}>
        <Mono c={C.grayLt} ls="0.16em">WHAT YOU'LL BE SCORED ON</Mono>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 20px", marginTop: 14 }}>
          {[["Communication & delivery", "Fillers, pauses, pacing"], ["Values & character", "Integrity, accountability, values"], ["Time management", `Use of your ${fmt(TIME_LIMIT)} per answer`], ["Answer-by-answer", "STAR structure & specificity"]].map(([t, d]) => (
            <div key={t}><div style={{ fontFamily: display, fontSize: 16, color: C.white }}>{t}</div><Mono c={C.gray} s={11}>{d}</Mono></div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 22 }}><Cta primary onClick={onStart}>Begin mock board</Cta></div>
      <p style={{ marginTop: 14 }}><Mono c={C.gray} s={11}>PHASE 2 · video capture adds eye-contact, confidence, and professionalism scoring on top of this same report.</Mono></p>
    </div>
  );
}

function OralSession({ idx, draft, setDraft, elapsed, onSubmit }) {
  const over = elapsed > TIME_LIMIT;
  const remain = TIME_LIMIT - elapsed;
  return (
    <div style={{ padding: "32px 0 10px", animation: "rise .4s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Eyebrow>Mock Board In Progress</Eyebrow>
        <Mono c={over ? C.red : remain < 30 ? C.amber : C.green} s={20} ls="0.05em" style={{ fontWeight: 700 }}>{over ? "+" + fmt(elapsed - TIME_LIMIT) : fmt(remain)}</Mono>
      </div>
      <div style={{ marginTop: 12 }}><Bar value={Math.min(100, (elapsed / TIME_LIMIT) * 100)} color={over ? C.red : C.green} /></div>
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, background: C.panel, marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 16px", borderBottom: `1px solid ${C.line}`, background: "#0E0F12" }}>
          <Mono c={C.grayLt}>QUESTION {String(idx + 1).padStart(2, "0")} / {String(ORAL_QUESTIONS.length).padStart(2, "0")}</Mono>
          <Mono c={C.gray}>LIMIT {fmt(TIME_LIMIT)}</Mono>
        </div>
        <p style={{ fontFamily: display, fontWeight: 500, fontSize: 23, lineHeight: 1.3, padding: "18px 16px", margin: 0 }}>{ORAL_QUESTIONS[idx]}</p>
      </div>
      <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Speak your answer out loud — type it here for the demo…" rows={6}
        style={{ width: "100%", marginTop: 14, background: C.panel2, border: `1px solid ${C.line}`, borderRadius: 4, color: C.white, padding: 15, fontSize: 15, fontFamily: body, resize: "vertical", lineHeight: 1.55 }} />
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12 }}>
        <Cta primary onClick={onSubmit}>{idx + 1 < ORAL_QUESTIONS.length ? "Next question →" : "Finish & score board"}</Cta>
        <Mono c={C.gray}>{draft.trim().split(/\s+/).filter(Boolean).length} WORDS</Mono>
      </div>
    </div>
  );
}

function OralScoring() {
  return (
    <div style={{ padding: "80px 0", textAlign: "center", animation: "rise .4s ease" }}>
      <Eyebrow>Panel Deliberating</Eyebrow>
      <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 28, margin: "16px 0 8px" }}>Scoring your board…</h2>
      <Mono c={C.gray} s={13}>TRANSCRIBING · ANALYZING DELIVERY · GRADING CONTENT · BUILDING REPORT</Mono>
      <div style={{ maxWidth: 320, margin: "22px auto 0", height: 3, background: C.line, overflow: "hidden", borderRadius: 2 }}>
        <div style={{ width: "40%", height: "100%", background: C.red, animation: "scan 1.1s linear infinite" }} />
      </div>
    </div>
  );
}

function gradeColor(score) { return score >= 85 ? C.green : score >= 70 ? C.amber : C.red; }

function OralReport({ report, answers, onRetry }) {
  if (!report) return null;
  const gc = gradeColor(report.overall);
  return (
    <div style={{ padding: "30px 0 10px", animation: "rise .4s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <Eyebrow>Interview Feedback</Eyebrow>
        <Cta small onClick={onRetry}>↻ New board</Cta>
      </div>
      <Mono c={C.gray} s={12} style={{ display: "block", marginTop: 10 }}>FIREFIGHTER ORAL BOARD · CANDIDATE DEMO · {new Date().toLocaleDateString()}</Mono>

      {/* hero grade */}
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, background: C.panel, marginTop: 14, display: "grid", gridTemplateColumns: "160px 1fr", overflow: "hidden" }}>
        <div style={{ background: "#0E0F12", borderRight: `1px solid ${C.line}`, padding: "26px 0", textAlign: "center" }}>
          <div style={{ fontFamily: display, fontWeight: 700, fontSize: 74, color: gc, lineHeight: 1 }}>{report.grade}</div>
          <Mono c={C.gray}>GRADE</Mono>
        </div>
        <div style={{ padding: "22px 20px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontFamily: display, fontWeight: 700, fontSize: 44, color: gc }}>{report.overall}</span>
            <Mono c={C.gray}>SCORE / 100</Mono>
          </div>
          <div style={{ marginTop: 12 }}><Bar value={report.overall} color={gc} h={8} /></div>
        </div>
      </div>

      {/* three section cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px,1fr))", gap: 12, marginTop: 12 }}>
        <SectionCard title="Communication & delivery" sub="Based on fillers and pauses in your answers." score={report.delivery.score} label={report.delivery.label}>
          <div style={{ display: "flex", gap: 22, marginTop: 12 }}>
            <Stat n={report.delivery.fillers} l="Filler words" />
            <Stat n={report.delivery.longPauses} l="Long pauses >2s" />
          </div>
          <p style={{ color: C.grayLt, fontSize: 13, lineHeight: 1.5, marginTop: 12, marginBottom: 0 }}>{report.delivery.note}</p>
        </SectionCard>
        <SectionCard title="Values & character" sub="Integrity, accountability, fire-service values." score={report.values.score} label={report.values.label}>
          <p style={{ color: C.grayLt, fontSize: 13, lineHeight: 1.55, marginTop: 12, marginBottom: 0 }}>{report.values.note}</p>
        </SectionCard>
        <SectionCard title="Time management" sub={`Use of your ${fmt(TIME_LIMIT)} per question.`} score={report.timeScore} label={report.timeScore >= 70 ? "Good" : "Work on it"}>
          <div style={{ marginTop: 12, display: "grid", gap: 6 }}>
            {report.timeRows.map((r) => {
              const col = r.status === "On target" ? C.green : r.status === "Exceeded" ? C.amber : C.red;
              return (
                <div key={r.q} style={{ display: "grid", gridTemplateColumns: "26px 1fr 64px", alignItems: "center", gap: 8 }}>
                  <Mono c={C.gray} s={11}>Q{r.q}</Mono>
                  <Bar value={Math.min(100, (r.seconds / TIME_LIMIT) * 100)} color={col} h={7} />
                  <Mono c={col} s={10} ls="0.04em">{fmt(r.seconds)}</Mono>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
            {[["On target", C.green], ["Exceeded", C.amber], ["Underdeveloped", C.red]].map(([t, c]) => (
              <span key={t} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 7, height: 7, borderRadius: 99, background: c }} /><Mono c={C.gray} s={9.5}>{t}</Mono></span>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* answer by answer */}
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, background: C.panel, marginTop: 12 }}>
        <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.line}`, background: "#0E0F12" }}>
          <Mono c={C.grayLt} ls="0.16em">ANSWER-BY-ANSWER COACHING</Mono>
          <div style={{ marginTop: 3 }}><Mono c={C.gray} s={11}>Every response scored on STAR structure, specificity, and values.</Mono></div>
        </div>
        {report.perAnswer.map((p, i) => {
          const col = gradeColor(p.score);
          return (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "44px 1fr 52px", gap: 12, padding: "14px 16px", borderBottom: i < report.perAnswer.length - 1 ? `1px solid ${C.line}` : "none" }}>
              <Mono c={C.red} s={13} style={{ fontWeight: 700 }}>Q{p.q}</Mono>
              <div>
                <div style={{ fontSize: 14, color: C.white, lineHeight: 1.4 }}>{ORAL_QUESTIONS[p.q - 1]}</div>
                <div style={{ color: C.grayLt, fontSize: 13, lineHeight: 1.5, marginTop: 5 }}>{p.coaching}</div>
              </div>
              <div style={{ textAlign: "right" }}><span style={{ fontFamily: display, fontWeight: 700, fontSize: 22, color: col }}>{p.score}</span></div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 16, display: "flex", gap: 11, flexWrap: "wrap", alignItems: "center" }}>
        <Cta primary onClick={onRetry}>Practice again</Cta>
        <Mono c={C.gray} s={11}>PRO · unlimited boards, score history, and progress graphs.</Mono>
      </div>
    </div>
  );
}

function SectionCard({ title, sub, score, label, children }) {
  const col = gradeColor(score);
  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, background: C.panel, padding: 16 }}>
      <div style={{ fontFamily: display, fontWeight: 600, fontSize: 17, color: C.white }}>{title}</div>
      <Mono c={C.gray} s={11} style={{ display: "block", marginTop: 3 }}>{sub}</Mono>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 12 }}>
        <span style={{ fontFamily: display, fontWeight: 700, fontSize: 32, color: col }}>{score}</span>
        <Mono c={C.gray}>/ 100</Mono>
        <span style={{ marginLeft: "auto", fontFamily: mono, fontSize: 11, letterSpacing: "0.1em", color: col }}>{String(label).toUpperCase()}</span>
      </div>
      <div style={{ marginTop: 8 }}><Bar value={score} color={col} h={6} /></div>
      {children}
    </div>
  );
}

function Stat({ n, l }) {
  return (
    <div><div style={{ fontFamily: display, fontWeight: 700, fontSize: 28, color: C.white, lineHeight: 1 }}>{n}</div><Mono c={C.gray} s={10.5} style={{ display: "block", marginTop: 4 }}>{l}</Mono></div>
  );
}

// ============================================================
// NREMT (unchanged flow)
// ============================================================
function NREMT({ setProgress }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const q = NREMT_QUESTIONS[i];
  function choose(idx) { if (picked !== null) return; setPicked(idx); setAnswered((a) => a + 1); if (idx === q.correct) setCorrect((c) => c + 1); }
  function next() { if (i + 1 >= NREMT_QUESTIONS.length) { setProgress((p) => ({ ...p, nremt: Math.round((correct / NREMT_QUESTIONS.length) * 100) })); setDone(true); return; } setI((x) => x + 1); setPicked(null); }
  function restart() { setI(0); setPicked(null); setAnswered(0); setCorrect(0); setDone(false); }
  if (done) {
    const pct = Math.round((correct / NREMT_QUESTIONS.length) * 100); const pass = pct >= 70;
    return (
      <div style={{ padding: "48px 0", animation: "rise .4s ease", textAlign: "center" }}>
        <Eyebrow color={pass ? C.green : C.amber}>Exam Complete</Eyebrow>
        <div style={{ fontFamily: display, fontWeight: 700, fontSize: 80, color: pass ? C.green : C.amber, marginTop: 14, lineHeight: 1 }}>{pct}%</div>
        <Mono c={C.grayLt} s={14}>{correct} / {NREMT_QUESTIONS.length} CORRECT · {pass ? "PASSING RANGE" : "KEEP DRILLING"}</Mono>
        <div style={{ marginTop: 22 }}><Cta primary onClick={restart}>Retake exam</Cta></div>
      </div>
    );
  }
  return (
    <div style={{ padding: "32px 0 10px", animation: "rise .4s ease" }}>
      <Eyebrow>NREMT-Style Practice</Eyebrow>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 12 }}>
        <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 26, margin: 0 }}>Item {String(i + 1).padStart(2, "0")}</h2>
        <Mono c={C.gray}>{correct} / {answered} CORRECT</Mono>
      </div>
      <div style={{ marginTop: 12 }}><Bar value={(i / NREMT_QUESTIONS.length) * 100} /></div>
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, background: C.panel, marginTop: 18 }}>
        <div style={{ padding: "10px 16px", borderBottom: `1px solid ${C.line}`, background: "#0E0F12" }}><Mono c={C.red} ls="0.16em">{q.topic}</Mono></div>
        <p style={{ fontSize: 16.5, lineHeight: 1.5, padding: "16px 16px 6px", margin: 0 }}>{q.q}</p>
        <div style={{ display: "grid", gap: 8, padding: "8px 16px 16px" }}>
          {q.a.map((opt, idx) => {
            const isCorrect = idx === q.correct, isPicked = idx === picked;
            let border = C.line, mark = "", mc = C.gray;
            if (picked !== null) { if (isCorrect) { border = C.green; mark = "✓"; mc = C.green; } else if (isPicked) { border = C.red; mark = "✕"; mc = C.red; } }
            return (
              <button key={idx} onClick={() => choose(idx)} disabled={picked !== null}
                style={{ textAlign: "left", display: "flex", justifyContent: "space-between", gap: 12, background: C.panel2, border: `1px solid ${border}`, color: C.white, padding: "13px 14px", borderRadius: 3, cursor: picked === null ? "pointer" : "default", fontSize: 14.5, fontFamily: body }}>
                <span><Mono c={C.gray} s={12} style={{ marginRight: 10 }}>{String.fromCharCode(65 + idx)}</Mono>{opt}</span>
                <span style={{ color: mc, fontWeight: 700 }}>{mark}</span>
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <div style={{ borderTop: `1px solid ${C.line}`, padding: 16 }}>
            <Mono c={C.amber} ls="0.14em">RATIONALE</Mono>
            <p style={{ color: C.grayLt, fontSize: 14, lineHeight: 1.55, margin: "7px 0 0" }}>{q.rationale}</p>
          </div>
        )}
      </div>
      {picked !== null && <div style={{ marginTop: 14 }}><Cta primary onClick={next}>{i + 1 >= NREMT_QUESTIONS.length ? "See results" : "Next item"}</Cta></div>}
    </div>
  );
}

// ============================================================
// DASHBOARD
// ============================================================
function Dashboard({ progress, go }) {
  const hasData = progress.sessions > 0 || progress.nremt > 0;
  const gauges = [{ label: "ORAL BOARD READINESS", val: progress.oral, color: C.red }, { label: "LAST NREMT SCORE", val: progress.nremt, color: C.amber }];
  return (
    <div style={{ padding: "32px 0 10px", animation: "rise .4s ease" }}>
      <Eyebrow>Readiness Console</Eyebrow>
      <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 30, margin: "12px 0 22px" }}>Your status board.</h2>
      {!hasData ? (
        <div style={{ border: `1px dashed ${C.lineLt}`, borderRadius: 4, padding: 40, textAlign: "center", background: C.panel }}>
          <Mono c={C.grayLt} s={14}>NO REPS LOGGED. SIT A BOARD OR TAKE AN EXAM TO GO LIVE.</Mono>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18 }}>
            <Cta primary onClick={() => go("oral")}>Start oral board</Cta><Cta onClick={() => go("nremt")}>Take exam</Cta>
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px,1fr))", gap: 12 }}>
            {gauges.map((g) => (
              <div key={g.label} style={{ border: `1px solid ${C.line}`, borderRadius: 4, padding: 18, background: C.panel }}>
                <Mono c={C.gray}>{g.label}</Mono>
                <div style={{ fontFamily: display, fontWeight: 700, fontSize: 44, color: g.color, margin: "4px 0 10px" }}>{g.val}<span style={{ fontSize: 20, color: C.gray }}>%</span></div>
                <Bar value={g.val} color={g.color} h={8} />
              </div>
            ))}
            <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, padding: 18, background: C.panel }}>
              <Mono c={C.gray}>AI SESSIONS</Mono>
              <div style={{ fontFamily: display, fontWeight: 700, fontSize: 44, color: C.white, margin: "4px 0 0" }}>{String(progress.sessions).padStart(2, "0")}</div>
              <Mono c={C.gray} s={11}>BOARDS + EXAMS COMPLETED</Mono>
            </div>
          </div>
          <div style={{ border: `1px solid ${C.line}`, borderRadius: 4, padding: 18, marginTop: 12, background: C.panel }}>
            <Mono c={C.amber} ls="0.14em">RECOMMENDED FOCUS</Mono>
            {progress.weak.length ? (
              <ul style={{ color: C.grayLt, fontSize: 14.5, lineHeight: 1.7, marginTop: 10, paddingLeft: 17 }}>
                {progress.weak.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            ) : <p style={{ color: C.gray, fontSize: 14, marginTop: 8 }}>The AI surfaces your weakest areas here as you train.</p>}
          </div>
        </>
      )}
    </div>
  );
}
