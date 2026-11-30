import { Prisma } from "@prisma/client";
import { isSchemaOutOfDate, prisma } from "./db";
import { parseAnswers, type Answers } from "./journeys";

/** The signed-in learner's saved diagnostic answers, or null (none yet, or the column isn't deployed). */
export async function getYouAnswers(userId: string): Promise<Answers | null> {
  try {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { youAnswers: true } });
    return parseAnswers(u?.youAnswers);
  } catch (err) {
    if (isSchemaOutOfDate(err)) return null;
    throw err;
  }
}

export async function saveYouAnswers(userId: string, a: Answers | null): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: a ? { youAnswers: a, youAnsweredAt: new Date() } : { youAnswers: Prisma.DbNull, youAnsweredAt: null },
  });
}
