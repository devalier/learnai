import { getSession } from "@/lib/auth";
import { getYouAnswers } from "@/lib/you";
import Wizard from "@/components/Wizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Welcome — learnai" };

export default async function Welcome() {
  const session = await getSession();
  const initial = session ? await getYouAnswers(session.sub) : null;
  return <Wizard isAuthed={!!session} initial={initial} />;
}
