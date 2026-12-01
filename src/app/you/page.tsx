import { getSession } from "@/lib/auth";
import { getPrimaryCourse, getUserProgress } from "@/lib/data";
import { getYouAnswers } from "@/lib/you";
import TopBar from "@/components/TopBar";
import YouView, { type YouModule } from "@/components/YouView";

export const dynamic = "force-dynamic";
export const metadata = { title: "You — learnai" };

export default async function YouPage() {
  const session = await getSession();
  const course = await getPrimaryCourse();
  const modules: YouModule[] = (course?.sections ?? []).flatMap((s) =>
    s.modules.map((m) => ({
      id: m.id,
      code: m.code,
      title: m.title,
      topic: m.topic,
      tier: m.tier,
      resources: m.resources.map((r) => ({ id: r.id, title: r.title, type: r.type, durationMin: r.durationMin })),
    }))
  );
  let doneModules: string[] = [];
  let doneResources: string[] = [];
  let answers = null;
  if (session) {
    const p = await getUserProgress(session.sub);
    doneModules = [...p.modules];
    doneResources = [...p.resources];
    answers = await getYouAnswers(session.sub);
  }
  return (
    <>
      <TopBar session={session} />
      <div className="shell">
        <YouView
          isAuthed={!!session}
          firstName={session ? session.name.split(" ")[0] : null}
          serverAnswers={answers}
          modules={modules}
          doneModules={doneModules}
          doneResources={doneResources}
        />
      </div>
    </>
  );
}
