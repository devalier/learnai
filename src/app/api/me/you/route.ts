import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readBody } from "@/lib/body";
import { parseAnswers } from "@/lib/journeys";
import { TOO_MANY, hit } from "@/lib/ratelimit";
import { getYouAnswers, saveYouAnswers } from "@/lib/you";

export const dynamic = "force-dynamic";

/** The signed-in learner's diagnostic answers. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ signedIn: false, answers: null });
  return NextResponse.json({ signedIn: true, answers: await getYouAnswers(session.sub) });
}

/** Save (replace) the answers. Only known question/option ids are accepted. */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (await hit(`you:${session.sub}`, { max: 30, windowMs: 60 * 60 * 1000 })) return NextResponse.json(TOO_MANY, { status: 429 });
  const parsed = await readBody(req, 2048);
  if ("res" in parsed) return parsed.res;
  const answers = parseAnswers(parsed.body.answers);
  if (!answers) return NextResponse.json({ error: "INVALID", message: "Those answers aren't recognised." }, { status: 400 });
  await saveYouAnswers(session.sub, answers);
  return NextResponse.json({ ok: true, answers });
}

/** Forget the answers. */
export async function DELETE() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  await saveYouAnswers(session.sub, null);
  return NextResponse.json({ ok: true });
}
