import { getSession } from "@/lib/auth";
import { getPrimaryCourse, getUserProgress } from "@/lib/data";
import TopBar from "@/components/TopBar";
import Board, { BoardCourse } from "@/components/Board";
import Link from "next/link";
import { myResourceVotes, ratableResourceIds } from "@/lib/resourcevote";
import SovereignAiBadge from "@/components/SovereignAiBadge";
import { aiStatus } from "@/lib/aisettings";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ m?: string; from?: string }> }) {
  const { m, from } = await searchParams;
  const session = await getSession();
  const course = await getPrimaryCourse();
  // The Mistral credit only while Mistral is the AI actually in use.
  const onMistral = (await aiStatus().catch(() => null))?.provider === "mistral";

  let doneModules: string[] = [];
  let doneResources: string[] = [];
  let ratable = new Set<string>();
  let myVotes = new Map<string, number>();
  if (session) {
    const p = await getUserProgress(session.sub);
    doneModules = [...p.modules];
    doneResources = [...p.resources];
    try {
      [ratable, myVotes] = await Promise.all([ratableResourceIds(session.sub), myResourceVotes(session.sub)]);
    } catch {
      // the new tables may not exist yet (code deployed before the schema): rating is simply off
    }
  }

  return (
    <>
      {onMistral && <SovereignAiBadge />}
      <TopBar session={session} />
      <div className="shell">
        {!course ? (
          <div style={{ padding: "80px 0" }}>
            <h1 className="serif" style={{ fontSize: 40 }}>No curriculum yet</h1>
            <p style={{ color: "var(--fg-dim)", marginTop: 12 }}>
              An admin needs to add a course. {session?.role === "ADMIN" ? (
                <Link href="/admin" style={{ color: "var(--amber)", textDecoration: "underline" }}>Open the admin console →</Link>
              ) : null}
            </p>
          </div>
        ) : (
          <Board
            course={withRatings(toBoardCourse(course), ratable, myVotes)}
            initialModules={doneModules}
            initialResources={doneResources}
            isAuthed={!!session}
            firstName={session ? session.name.split(" ")[0] : null}
            openCode={typeof m === "string" ? m.slice(0, 32) : null}
            fromYou={from === "you"}
          />
        )}

        <footer className="footer">
          <span>learnai · part of learn · <Link href="/privacy" style={{ color: "var(--fg-dim)" }}>Privacy</Link> · <Link href="/terms" style={{ color: "var(--fg-dim)" }}>Terms</Link> · <Link href="/cookies" style={{ color: "var(--fg-dim)" }}>Cookies</Link></span>
          <span>
            {session ? (
              <>Signed in as {session.email}</>
            ) : (
              <><Link href="/login" style={{ color: "var(--fg-dim)" }}>Sign in</Link> · <Link href="/register" style={{ color: "var(--fg-dim)" }}>Create account</Link></>
            )}
          </span>
        </footer>
      </div>
    </>
  );
}

function toBoardCourse(course: NonNullable<Awaited<ReturnType<typeof getPrimaryCourse>>>): BoardCourse {
  return {
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    sections: course.sections.map((s) => ({
      id: s.id,
      kicker: s.kicker,
      title: s.title,
      subtitle: s.subtitle,
      modules: s.modules.map((m) => ({
        id: m.id,
        code: m.code,
        title: m.title,
        topic: m.topic,
        timeSlot: m.timeSlot,
        duration: m.duration,
        summary: m.summary,
        body: m.body,
        tier: m.tier,
        resources: m.resources.map((r) => ({
          id: r.id,
          type: r.type,
          title: r.title,
          url: r.url,
          author: r.author,
          durationMin: r.durationMin,
          note: r.note,
        })),
      })),
    })),
  };
}

function withRatings(c: BoardCourse, ratable: Set<string>, mine: Map<string, number>): BoardCourse {
  if (ratable.size === 0 && mine.size === 0) return c;
  return {
    ...c,
    sections: c.sections.map((s) => ({
      ...s,
      modules: s.modules.map((m) => ({
        ...m,
        resources: m.resources.map((r) => ({ ...r, canRate: ratable.has(r.id), myVote: mine.get(r.id) ?? 0 })),
      })),
    })),
  };
}
