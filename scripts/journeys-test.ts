/**
 * Checks every learning-journey step still points at something real in The List:
 * the module code exists and, where a step names a resource, a live resource on that
 * module starts with that title. Also checks each journey's tree has no unknown or
 * cyclic parents, and that the diagnostic maps every possible set of answers.
 * Needs a seeded DATABASE_URL.   npm run test:journeys
 */
import { PrismaClient } from "@prisma/client";
import { JOURNEYS, MODULE_PREREQS, QUESTIONS, classify, rankJourneys, type Answers } from "../src/lib/journeys";

const prisma = new PrismaClient();
const norm = (s: string) => s.toLowerCase().replace(/[‘’']/g, "'").replace(/\s+/g, " ").trim();

async function main() {
  const problems: string[] = [];
  const mods = await prisma.module.findMany({
    where: { retiredAt: null },
    select: { code: true, resources: { where: { retiredAt: null }, select: { title: true } } },
  });
  const byCode = new Map(mods.map((m) => [m.code, m]));

  if (JOURNEYS.length < 10 || JOURNEYS.length > 14) problems.push(`${JOURNEYS.length} journeys; expected about a dozen`);
  for (const j of JOURNEYS) {
    const keys = new Set(j.steps.map((s) => s.key));
    if (keys.size !== j.steps.length) problems.push(`${j.id}: duplicate step keys`);
    for (const s of j.steps) {
      const m = byCode.get(s.code);
      if (!m) problems.push(`${j.id}/${s.key}: no module ${s.code}`);
      else if (s.res && !m.resources.some((r) => norm(r.title).startsWith(norm(s.res!))))
        problems.push(`${j.id}/${s.key}: no resource "${s.res}" on ${s.code}`);
      for (const p of s.after ?? []) if (!keys.has(p)) problems.push(`${j.id}/${s.key}: unknown parent ${p}`);
    }
    // cycle check
    const by = new Map(j.steps.map((s) => [s.key, s]));
    const visit = (k: string, path: string[]): void => {
      if (path.includes(k)) return void problems.push(`${j.id}: cycle ${[...path, k].join(" > ")}`);
      for (const p of by.get(k)?.after ?? []) visit(p, [...path, k]);
    };
    for (const s of j.steps) visit(s.key, []);
  }
  for (const code of Object.keys(MODULE_PREREQS)) if (!byCode.has(code)) problems.push(`prereq tree: no module ${code}`);

  // Every combination of answers classifies and ranks all journeys; tally the types.
  const tally = new Map<string, number>();
  const firstJourney = new Map<string, number>();
  const combos = QUESTIONS.reduce<Answers[]>(
    (acc, q) => acc.flatMap((a) => q.options.map((o) => ({ ...a, [q.id]: o.id }) as Answers)),
    [{} as Answers]
  );
  for (const a of combos) {
    const t = classify(a);
    tally.set(t.name, (tally.get(t.name) ?? 0) + 1);
    const r = rankJourneys(a, t);
    if (r.length !== JOURNEYS.length) problems.push("ranking dropped a journey");
    if ((t.id === "careful" || t.id === "curious") && !r[0].journey.gentle) problems.push(`${t.id} not given a gentle start`);
    firstJourney.set(r[0].journey.title, (firstJourney.get(r[0].journey.title) ?? 0) + 1);
  }
  console.log(`${combos.length} answer combinations`);
  console.log("types:", Object.fromEntries(tally));
  console.log("first journey:", Object.fromEntries(firstJourney));
  const unused = JOURNEYS.filter((j) => !firstJourney.has(j.title)).map((j) => j.title);
  if (unused.length) console.log("never ranked first (fine, still listed):", unused);

  if (problems.length) {
    console.error(`\n${problems.length} problem(s):\n  ` + problems.join("\n  "));
    process.exit(1);
  }
  console.log("\nOK: every journey step resolves.");
}

main().finally(() => prisma.$disconnect());
