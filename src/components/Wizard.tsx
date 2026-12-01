"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LOCAL_KEY, QUESTIONS, classify, parseAnswers, rankJourneys, type Answers, type QuestionId } from "@/lib/journeys";

type Phase = "intro" | "ask" | "build" | "reveal";

function saveLocal(a: Answers) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ answers: a, at: new Date().toISOString() }));
  } catch {
    // storage blocked: the account copy (if signed in) still holds them
  }
}

export default function Wizard({ isAuthed, initial }: { isAuthed: boolean; initial: Answers | null }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("intro");
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Partial<Answers>>(initial ?? {});
  const [leaving, setLeaving] = useState(false);

  const q = QUESTIONS[i];
  const answers = useMemo(() => parseAnswers(picked), [picked]);
  const type = answers ? classify(answers) : null;
  const top = useMemo(() => (answers ? rankJourneys(answers).slice(0, 3) : []), [answers]);
  const hue = phase === "reveal" && type ? type.hue : [210, 160, 42, 280, 20][i] ?? 210;

  const go = useCallback((fn: () => void) => {
    setLeaving(true);
    window.setTimeout(() => {
      fn();
      setLeaving(false);
    }, 260);
  }, []);

  const choose = useCallback(
    (qid: QuestionId, id: string) => {
      const next = { ...picked, [qid]: id };
      setPicked(next);
      window.setTimeout(() => {
        go(() => {
          if (i < QUESTIONS.length - 1) setI(i + 1);
          else {
            const a = parseAnswers(next);
            if (!a) return;
            saveLocal(a);
            if (isAuthed)
              fetch("/api/me/you", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ answers: a }),
              }).catch(() => {});
            setPhase("build");
          }
        });
      }, 220);
    },
    [picked, i, go, isAuthed]
  );

  useEffect(() => {
    if (phase !== "build") return;
    const t = window.setTimeout(() => setPhase("reveal"), 2300);
    return () => window.clearTimeout(t);
  }, [phase]);

  const back = useCallback(() => {
    if (phase !== "ask") return;
    go(() => (i === 0 ? setPhase("intro") : setI(i - 1)));
  }, [phase, i, go]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (phase === "intro" && e.key === "Enter") go(() => setPhase("ask"));
      if (phase !== "ask") return;
      if (e.key === "ArrowLeft" || e.key === "Backspace") back();
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) choose(q.id, q.options[n - 1].id);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, q, choose, back, go]);

  return (
    <div className="wz" style={{ "--h": hue } as React.CSSProperties}>
      <div className="wz-aurora" aria-hidden>
        <span className="o1" />
        <span className="o2" />
        <span className="o3" />
      </div>

      <header className="wz-top">
        <Link href="/" className="brand">
          <span className="brand-dot" />
          learnai
        </Link>
        {phase === "ask" && (
          <div className="wz-progress" aria-label={`Question ${i + 1} of ${QUESTIONS.length}`}>
            {QUESTIONS.map((x, k) => (
              <span key={x.id} className={k < i ? "done" : k === i ? "now" : ""} />
            ))}
          </div>
        )}
        <Link href="/" className="wz-skip">{phase === "reveal" ? "Home" : "Skip for now"}</Link>
      </header>

      <main className={`wz-stage${leaving ? " out" : ""}`}>
        {phase === "intro" && (
          <section className="wz-card wz-intro">
            <div className="wz-eyebrow">Welcome</div>
            <h1 className="serif">
              You don&rsquo;t need to be technical.<br />
              <em>You need a place to start.</em>
            </h1>
            <p className="wz-sub">
              Five quick questions. No test, no score, nothing you can get wrong. From your answers we&rsquo;ll lay out the
              journeys that fit you, in plain language, at your pace.
            </p>
            <div className="wz-actions">
              <button className="btn btn-primary wz-go" onClick={() => go(() => setPhase("ask"))} autoFocus>
                Let&rsquo;s begin <span aria-hidden>→</span>
              </button>
              <span className="wz-fine">About a minute · you can change your answers any time</span>
            </div>
          </section>
        )}

        {phase === "ask" && (
          <section className="wz-card" key={q.id}>
            <div className="wz-eyebrow">
              {q.eyebrow} <span className="wz-count">{i + 1} / {QUESTIONS.length}</span>
            </div>
            <h2 className="serif wz-q">{q.title}</h2>
            <p className="wz-sub">{q.sub}</p>
            <div className={`wz-opts n${q.options.length}`} role="radiogroup" aria-label={q.title}>
              {q.options.map((o, k) => (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={picked[q.id] === o.id}
                  className={`wz-opt${picked[q.id] === o.id ? " on" : ""}`}
                  style={{ animationDelay: `${k * 45}ms` }}
                  onClick={() => choose(q.id, o.id)}
                >
                  <span className="wz-glyph" aria-hidden>{o.glyph}</span>
                  <span className="wz-otext">
                    <b>{o.label}</b>
                    {o.hint && <span>{o.hint}</span>}
                  </span>
                  <kbd aria-hidden>{k + 1}</kbd>
                </button>
              ))}
            </div>
            <button className="wz-back" onClick={back}>← Back</button>
          </section>
        )}

        {phase === "build" && (
          <section className="wz-card wz-build" aria-live="polite">
            <svg viewBox="0 0 200 140" className="wz-grow" aria-hidden>
              <path d="M100 135 V80" />
              <path d="M100 95 C100 80 70 78 60 60" />
              <path d="M100 90 C100 74 130 72 140 55" />
              <path d="M60 60 C55 48 40 44 34 30" />
              <path d="M60 60 C64 46 76 40 80 26" />
              <path d="M140 55 C136 42 124 36 120 22" />
              <path d="M140 55 C146 42 160 38 166 26" />
              {[[34, 30], [80, 26], [120, 22], [166, 26], [100, 80], [60, 60], [140, 55]].map(([x, y], k) => (
                <circle key={k} cx={x} cy={y} r={k < 4 ? 5 : 3.5} style={{ animationDelay: `${0.7 + k * 0.12}s` }} />
              ))}
            </svg>
            <h2 className="serif wz-q">Growing your learning tree…</h2>
            <p className="wz-sub">Matching your answers to twelve journeys through the programme.</p>
          </section>
        )}

        {phase === "reveal" && type && answers && (
          <section className="wz-card wz-reveal">
            <div className="wz-eyebrow">You are</div>
            <h1 className="serif wz-type">{type.name}</h1>
            <p className="wz-line">{type.line}</p>
            <p className="wz-sub">{type.promise}</p>
            <div className="wz-picks">
              {top.map(({ journey, reason }, k) => (
                <div key={journey.id} className="wz-pick" style={{ "--jh": journey.hue, animationDelay: `${0.15 + k * 0.12}s` } as React.CSSProperties}>
                  <span className="wz-pick-glyph" aria-hidden>{journey.glyph}</span>
                  <div>
                    <b>{journey.title}</b>
                    <span>{reason}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="wz-actions">
              <button className="btn btn-primary wz-go" onClick={() => router.push("/you")} autoFocus>
                See your journeys <span aria-hidden>→</span>
              </button>
              <button className="btn btn-ghost" onClick={() => go(() => { setI(0); setPhase("ask"); })}>Change answers</button>
            </div>
            {!isAuthed && (
              <p className="wz-fine" style={{ marginTop: 18 }}>
                Saved on this device only. <Link href="/register">Create a free account</Link> to keep it everywhere and save your ticks.
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
