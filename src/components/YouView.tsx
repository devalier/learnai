"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  LOCAL_KEY,
  MODULE_PREREQS,
  QUESTIONS,
  classify,
  journeyMinutes,
  layer,
  optionLabel,
  paceLabel,
  parseAnswers,
  rankJourneys,
  type Answers,
  type Journey,
  type JourneyStep,
} from "@/lib/journeys";

export type YouModule = {
  id: string;
  code: string;
  title: string;
  topic: string;
  tier: string;
  resources: { id: string; title: string; type: string; durationMin: number | null }[];
};

type Resolved = JourneyStep & { moduleId: string | null; resourceId: string | null; done: boolean; href: string };

const norm = (s: string) => s.toLowerCase().replace(/[‘’']/g, "'").replace(/\s+/g, " ").trim();

function readLocal(): Answers | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? parseAnswers(JSON.parse(raw).answers) : null;
  } catch {
    return null;
  }
}

export default function YouView({
  isAuthed,
  firstName,
  serverAnswers,
  modules,
  doneModules,
  doneResources,
}: {
  isAuthed: boolean;
  firstName: string | null;
  serverAnswers: Answers | null;
  modules: YouModule[];
  doneModules: string[];
  doneResources: string[];
}) {
  const [answers, setAnswers] = useState<Answers | null>(serverAnswers);
  const [ready, setReady] = useState(!!serverAnswers);
  const [open, setOpen] = useState<string | null>(null);

  // Signed out: answers live on this device. Signed in with none saved yet: adopt this device's.
  useEffect(() => {
    if (serverAnswers) return;
    const local = readLocal();
    if (local) {
      setAnswers(local);
      if (isAuthed)
        fetch("/api/me/you", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: local }),
        }).catch(() => {});
    }
    setReady(true);
  }, [serverAnswers, isAuthed]);

  const doneM = useMemo(() => new Set(doneModules), [doneModules]);
  const doneR = useMemo(() => new Set(doneResources), [doneResources]);
  const byCode = useMemo(() => new Map(modules.map((m) => [m.code, m])), [modules]);

  const resolve = useMemo(
    () => (s: JourneyStep): Resolved => {
      const m = byCode.get(s.code);
      const r = m && s.res ? m.resources.find((x) => norm(x.title).startsWith(norm(s.res!))) : undefined;
      const done = r ? doneR.has(r.id) : m ? doneM.has(m.id) : false;
      return { ...s, moduleId: m?.id ?? null, resourceId: r?.id ?? null, done, href: `/?m=${encodeURIComponent(s.code)}&from=you` };
    },
    [byCode, doneM, doneR]
  );

  const type = answers ? classify(answers) : null;
  const ranked = useMemo(() => (answers ? rankJourneys(answers) : []), [answers]);

  async function forget() {
    try {
      localStorage.removeItem(LOCAL_KEY);
    } catch {}
    if (isAuthed) await fetch("/api/me/you", { method: "DELETE" }).catch(() => {});
    setAnswers(null);
  }

  if (!ready) return <div className="you-loading" />;

  if (!answers || !type) {
    return (
      <section className="you-empty">
        <div className="you-empty-tree" aria-hidden>
          <MiniTree />
        </div>
        <div>
          <div className="hero-eyebrow">You</div>
          <h1 className="serif">
            Let&rsquo;s find where <em>you</em> start.
          </h1>
          <p className="hero-sub">
            Five questions, about a minute. No test and no wrong answers. We&rsquo;ll match you to the learning journeys
            that fit how you feel about AI, what you do, and what you want from it.
          </p>
          <div className="hero-cta">
            <Link href="/welcome" className="btn btn-primary">Answer five questions →</Link>
            <Link href="/map" className="btn btn-ghost">Just explore the map</Link>
          </div>
        </div>
      </section>
    );
  }

  const journeys = ranked.map((r) => {
    const steps = r.journey.steps.map(resolve);
    const core = steps.filter((s) => !s.deeper);
    const done = core.filter((s) => s.done).length;
    return { ...r, steps, done, total: core.length, minutes: journeyMinutes(r.journey) };
  });
  const yours = journeys.slice(0, 3);
  const more = journeys.slice(3);
  const current = yours.find((j) => j.done < j.total) ?? journeys.find((j) => j.done < j.total) ?? null;
  const nextStep = current ? pickNext(current.journey, current.steps) : null;
  const openId = open ?? yours[0]?.journey.id ?? null;

  return (
    <div className="you" style={{ "--th": type.hue } as React.CSSProperties}>
      {/* WHO YOU ARE */}
      <section className="you-hero">
        <div>
          <div className="hero-eyebrow">{firstName ? `${firstName}, you are` : "You are"}</div>
          <h1 className="serif you-type">{type.name}</h1>
          <p className="you-line">{type.line}</p>
          <p className="hero-sub">{type.promise}</p>
          <div className="you-answers">
            {QUESTIONS.map((q) => (
              <span key={q.id} className="you-chip" title={q.title}>{optionLabel(q.id, answers[q.id])}</span>
            ))}
          </div>
          <div className="you-tools">
            <Link href="/welcome" className="btn btn-ghost btn-sm">Change my answers</Link>
            <button className="btn btn-ghost btn-sm" onClick={forget}>Forget them</button>
            {!isAuthed && <span className="you-fine">Kept on this device only. <Link href="/register">Create an account</Link> to keep them everywhere.</span>}
          </div>
        </div>

        <aside className="you-next">
          {nextStep && current ? (
            <>
              <div className="rlabel">Your next step</div>
              <Link href={nextStep.href} className="you-next-card" style={{ "--jh": current.journey.hue } as React.CSSProperties}>
                <span className="you-next-j">{current.journey.glyph} {current.journey.title}</span>
                <b className="serif">{nextStep.label}</b>
                <span className="you-next-meta">~{nextStep.min} min · opens in The List</span>
              </Link>
              <p className="you-note">{type.note}</p>
            </>
          ) : (
            <>
              <div className="rlabel">All done</div>
              <p className="you-note">Every journey complete. Head to the 30-day plan and keep the habit.</p>
            </>
          )}
        </aside>
      </section>

      {/* YOUR JOURNEYS */}
      <div className="sec-head">
        <span className="kick">Start with these three</span>
        <div className="sec-line" />
      </div>
      <div className="you-journeys">
        {yours.map((j, k) => (
          <JourneyCard key={j.journey.id} j={j} rank={k + 1} answers={answers} open={openId === j.journey.id} onToggle={() => setOpen(openId === j.journey.id ? "" : j.journey.id)} />
        ))}
      </div>

      <div className="sec-head">
        <span className="kick">When you&rsquo;re ready · {more.length} more journeys</span>
        <div className="sec-line" />
      </div>
      <div className="you-journeys compact">
        {more.map((j) => (
          <JourneyCard key={j.journey.id} j={j} answers={answers} open={openId === j.journey.id} onToggle={() => setOpen(openId === j.journey.id ? "" : j.journey.id)} />
        ))}
      </div>

      {/* THE WHOLE LIST AS A TREE */}
      <div className="sec-head">
        <span className="kick">The whole programme, as one tree</span>
        <div className="sec-line" />
      </div>
      <p className="phase-intro">Each module leans on the ones above it. Green is done. Anything you start here also counts on The List and The Map.</p>
      <ProgrammeTree modules={modules} doneM={doneM} yours={new Set(yours.flatMap((j) => j.steps.map((s) => s.code)))} />
      <div style={{ height: 48 }} />
    </div>
  );
}

function pickNext(j: Journey, steps: Resolved[]): Resolved | null {
  const done = new Set(steps.filter((s) => s.done).map((s) => s.key));
  return (
    steps.find((s) => !s.deeper && !s.done && (s.after ?? []).every((p) => done.has(p))) ??
    steps.find((s) => !s.deeper && !s.done) ??
    null
  );
}

type JourneyView = { journey: Journey; reason: string; steps: Resolved[]; done: number; total: number; minutes: number };

function JourneyCard({ j, rank, answers, open, onToggle }: { j: JourneyView; rank?: number; answers: Answers; open: boolean; onToggle: () => void }) {
  const pct = j.total ? Math.round((j.done / j.total) * 100) : 0;
  return (
    <article className={`jcard${open ? " open" : ""}${j.done === j.total ? " complete" : ""}`} style={{ "--jh": j.journey.hue } as React.CSSProperties}>
      <button className="jcard-head" onClick={onToggle} aria-expanded={open}>
        <span className="jcard-glyph" aria-hidden>{j.journey.glyph}</span>
        <span className="jcard-main">
          {rank && <span className="jcard-rank">Journey {rank}</span>}
          <b className="serif">{j.journey.title}</b>
          <span className="jcard-promise">{j.journey.promise}</span>
          <span className="jcard-meta">
            {j.total} steps · {j.minutes} min · {paceLabel(j.minutes, answers)} at your pace
          </span>
          {rank && <span className="jcard-reason">{j.reason}</span>}
        </span>
        <span className="jcard-prog" aria-label={`${j.done} of ${j.total} done`}>
          <span className="ring sm" style={{ "--p": pct } as React.CSSProperties}><b>{j.done}/{j.total}</b></span>
        </span>
      </button>
      {open && (
        <div className="jcard-body">
          <p className="jcard-for">{j.journey.forWhom}</p>
          <Tree
            items={j.steps}
            render={(s) => (
              <Link href={s.href} className={`tnode${s.done ? " done" : ""}${s.deeper ? " deeper" : ""}`}>
                <span className="tnode-dot" aria-hidden>{s.done ? "✓" : ""}</span>
                <span className="tnode-text">
                  <b>{s.label}</b>
                  <span>{s.deeper ? "Optional, deeper · " : ""}~{s.min} min · {s.code}</span>
                </span>
              </Link>
            )}
          />
        </div>
      )}
    </article>
  );
}

function ProgrammeTree({ modules, doneM, yours }: { modules: YouModule[]; doneM: Set<string>; yours: Set<string> }) {
  const items = modules
    .filter((m) => m.code in MODULE_PREREQS)
    .map((m) => ({ ...m, key: m.code, after: MODULE_PREREQS[m.code] }));
  return (
    <div className="ptree">
      <Tree
        items={items}
        wide
        render={(m) => (
          <Link
            href={`/?m=${encodeURIComponent(m.code)}&from=you`}
            className={`tnode mod${doneM.has(m.id) ? " done" : ""}${yours.has(m.code) ? " yours" : ""}${m.tier !== "CORE" ? " deeper" : ""}`}
          >
            <span className="tnode-dot" aria-hidden>{doneM.has(m.id) ? "✓" : ""}</span>
            <span className="tnode-text">
              <b>{m.title}</b>
              <span>{m.code}{yours.has(m.code) ? " · on your journeys" : ""}</span>
            </span>
          </Link>
        )}
      />
    </div>
  );
}

/**
 * A layered tree: roots on top, each step below the steps it needs. Connectors are
 * drawn after layout from the nodes' measured positions, so the layout itself is
 * plain flexbox and wraps on narrow screens.
 */
function Tree<T extends { key: string; after?: string[] }>({ items, render, wide }: { items: T[]; render: (t: T) => React.ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const [paths, setPaths] = useState<{ d: string; key: string }[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const layers = useMemo(() => layer(items), [items]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      const b = el.getBoundingClientRect();
      const out: { d: string; key: string }[] = [];
      for (const it of items)
        for (const p of it.after ?? []) {
          const from = refs.current.get(p)?.getBoundingClientRect();
          const to = refs.current.get(it.key)?.getBoundingClientRect();
          if (!from || !to) continue;
          const x1 = from.left + from.width / 2 - b.left;
          const y1 = from.bottom - b.top;
          const x2 = to.left + to.width / 2 - b.left;
          const y2 = to.top - b.top;
          const my = (y1 + y2) / 2;
          out.push({ key: `${p}-${it.key}`, d: `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}` });
        }
      setPaths(out);
      setSize({ w: b.width, h: b.height });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items, layers]);

  return (
    <div className={`tree${wide ? " wide" : ""}`} ref={box}>
      <svg className="tree-lines" width={size.w} height={size.h} aria-hidden>
        {paths.map((p) => (
          <path key={p.key} d={p.d} />
        ))}
      </svg>
      {layers.map((row, k) => (
        <div className="tree-row" key={k}>
          {row.map((it) => (
            <div
              key={it.key}
              className="tree-cell"
              ref={(n) => {
                if (n) refs.current.set(it.key, n);
                else refs.current.delete(it.key);
              }}
            >
              {render(it)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function MiniTree() {
  return (
    <svg viewBox="0 0 200 140" className="wz-grow still">
      <path d="M100 135 V80" />
      <path d="M100 95 C100 80 70 78 60 60" />
      <path d="M100 90 C100 74 130 72 140 55" />
      <path d="M60 60 C55 48 40 44 34 30" />
      <path d="M60 60 C64 46 76 40 80 26" />
      <path d="M140 55 C136 42 124 36 120 22" />
      <path d="M140 55 C146 42 160 38 166 26" />
      {[[34, 30], [80, 26], [120, 22], [166, 26], [100, 80], [60, 60], [140, 55]].map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={k < 4 ? 5 : 3.5} />
      ))}
    </svg>
  );
}

