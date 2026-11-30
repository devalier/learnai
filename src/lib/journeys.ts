/**
 * The "You" section: a five-question diagnostic, the learner types it classifies
 * into, and the twelve learning journeys it ranks for each learner.
 *
 * Everything here is pure data and pure functions, shared by the client (the
 * wizard, the You page) and the server (validating what is saved). Journeys
 * point at The List by module `code` and, optionally, a resource title prefix.
 * A step whose resource is not found falls back to the module, so editing a
 * resource title in the admin console degrades a step, never breaks the page
 * (`npm run test:journeys` reports any reference that no longer resolves).
 */

// ─── The diagnostic ─────────────────────────────────────────────────────────

export type Option = { id: string; label: string; hint?: string; glyph: string };
export type Question = { id: QuestionId; eyebrow: string; title: string; sub: string; options: Option[] };
export type QuestionId = "feel" | "role" | "goal" | "worry" | "time";
export type Answers = Record<QuestionId, string>;

export const QUESTIONS: Question[] = [
  {
    id: "feel",
    eyebrow: "First, honestly",
    title: "When you hear “AI”, what’s closest to how you feel?",
    sub: "There’s no wrong answer. This only sets where we start.",
    options: [
      { id: "uneasy", glyph: "◌", label: "Uneasy", hint: "It’s moving fast and I’m not sure I trust it" },
      { id: "lost", glyph: "◔", label: "Curious, but lost", hint: "I want in, I just don’t know where the door is" },
      { id: "dabbling", glyph: "◑", label: "I’ve tried it", hint: "A few goes with ChatGPT or similar" },
      { id: "daily", glyph: "●", label: "I use it most days", hint: "I want to use it better, and judge it properly" },
    ],
  },
  {
    id: "role",
    eyebrow: "Your work",
    title: "Which sounds most like your work?",
    sub: "Pick the closest. You can change it later.",
    options: [
      { id: "lead", glyph: "▲", label: "I lead people or an organisation" },
      { id: "policy", glyph: "§", label: "Policy, legal or compliance" },
      { id: "service", glyph: "▣", label: "Running services or operations" },
      { id: "tech", glyph: "⌘", label: "IT, data or security" },
      { id: "money", glyph: "◈", label: "Budgets, buying or contracts" },
      { id: "people", glyph: "◉", label: "People, HR or communications" },
    ],
  },
  {
    id: "goal",
    eyebrow: "What you want",
    title: "What would make this worth your time?",
    sub: "The thing you’d be glad to be able to do in a month.",
    options: [
      { id: "understand", glyph: "✦", label: "Follow the conversation", hint: "Know what people mean, and when they’re bluffing" },
      { id: "work", glyph: "✎", label: "Make my own work easier", hint: "Use it well on real tasks, safely" },
      { id: "decide", glyph: "⚖", label: "Decide whether we should use it", hint: "Where it pays, where it doesn’t" },
      { id: "protect", glyph: "⛨", label: "Keep my organisation safe", hint: "Data, attacks, mistakes" },
      { id: "govern", glyph: "☷", label: "Set the rules others follow", hint: "Policy that enables rather than blocks" },
    ],
  },
  {
    id: "worry",
    eyebrow: "What’s on your mind",
    title: "What worries you most about AI?",
    sub: "We’ll meet it head-on, early, so it stops being a fog.",
    options: [
      { id: "fooled", glyph: "?", label: "Being fooled", hint: "Confident answers that are simply wrong" },
      { id: "data", glyph: "⊘", label: "Our data and the law", hint: "Privacy, copyright, the EU AI Act" },
      { id: "jobs", glyph: "♥", label: "People and jobs", hint: "Fairness, roles, what changes for whom" },
      { id: "attack", glyph: "⚡", label: "Attacks and outages", hint: "Machine-speed threats" },
      { id: "hype", glyph: "¤", label: "Wasting money on hype", hint: "Pilots that never pay back" },
      { id: "none", glyph: "—", label: "Nothing yet", hint: "I just want to get going" },
    ],
  },
  {
    id: "time",
    eyebrow: "Last one",
    title: "How much time can you give it each week?",
    sub: "Small and steady beats big and abandoned.",
    options: [
      { id: "15", glyph: "∙", label: "15 minutes", hint: "Here and there, between meetings" },
      { id: "60", glyph: "•", label: "About an hour", hint: "One proper sitting" },
      { id: "180", glyph: "●", label: "A few hours", hint: "I want to go properly" },
    ],
  },
];

/** Normalises untrusted input (a request body, localStorage) into complete Answers, or null. */
export function parseAnswers(raw: unknown): Answers | null {
  if (!raw || typeof raw !== "object") return null;
  const out = {} as Answers;
  for (const q of QUESTIONS) {
    const v = (raw as Record<string, unknown>)[q.id];
    if (typeof v !== "string" || !q.options.some((o) => o.id === v)) return null;
    out[q.id] = v;
  }
  return out;
}

export function optionLabel(q: QuestionId, id: string): string {
  return QUESTIONS.find((x) => x.id === q)?.options.find((o) => o.id === id)?.label ?? id;
}

// ─── Learner types ──────────────────────────────────────────────────────────

export type TypeId = "careful" | "curious" | "practical" | "decider" | "guardian" | "builder";
export type LearnerType = {
  id: TypeId;
  name: string;
  line: string;
  /** what we'll do for this type, in their terms */
  promise: string;
  /** a short, honest reassurance or challenge */
  note: string;
  hue: number;
};

export const TYPES: Record<TypeId, LearnerType> = {
  careful: {
    id: "careful",
    name: "The Careful Newcomer",
    line: "You want solid ground before you step. That’s a good instinct, not a weakness.",
    promise: "Short, plain steps. No jargon without a translation. You see what it can’t do before what it can.",
    note: "Most of the people who get AI badly wrong were never wary enough. You’re starting from the right place.",
    hue: 160,
  },
  curious: {
    id: "curious",
    name: "The Curious Starter",
    line: "You’re ready to go in. You just want a door, not a firehose.",
    promise: "The vocabulary first, then one hands-on habit, then the questions that matter at work.",
    note: "Twenty minutes in, you’ll follow conversations that sound like noise today.",
    hue: 210,
  },
  practical: {
    id: "practical",
    name: "The Practical User",
    line: "You’ve used it. Now you want it to be reliably useful, and to know when not to trust it.",
    promise: "Better requests, better checking, and a clear line on what never goes into a prompt.",
    note: "The gap between casual and good use is mostly checking, not cleverness.",
    hue: 42,
  },
  decider: {
    id: "decider",
    name: "The Decision-Maker",
    line: "You’ll be asked to say yes or no, and to spend money. You need judgement, not a tour.",
    promise: "Where value really appears, how to question a vendor, and one candidate use for your own unit.",
    note: "You don’t need to know how to build it. You need to know what to ask the people who do.",
    hue: 28,
  },
  guardian: {
    id: "guardian",
    name: "The Guardian",
    line: "Your job is to keep people, data and the organisation safe without becoming the department of no.",
    promise: "The law in plain words, the new attack surface, and governance as a path rather than a wall.",
    note: "Rules written by people who understand the mechanism get followed. Others get worked around.",
    hue: 280,
  },
  builder: {
    id: "builder",
    name: "The Builder",
    line: "You’re close to the machinery. You want the mechanism, the levers and the failure modes.",
    promise: "How a model actually produces an answer, the four levers, agents, and where real processes break demos.",
    note: "The hard part is rarely the model. It’s the unit of work, the data, and the edge cases.",
    hue: 232,
  },
};

type Weights = Partial<Record<string, number>>; // key: "question:option"

const TYPE_WEIGHTS: Record<TypeId, Weights> = {
  careful: { "feel:uneasy": 6, "worry:fooled": 1, "worry:jobs": 1, "goal:understand": 2, "time:15": 1 },
  curious: { "feel:lost": 5, "goal:understand": 3, "worry:none": 2, "feel:uneasy": 1 },
  practical: { "goal:work": 5, "feel:dabbling": 2, "feel:daily": 2, "role:service": 1, "role:people": 1 },
  decider: { "goal:decide": 5, "role:lead": 3, "role:money": 3, "worry:hype": 2 },
  guardian: {
    "goal:protect": 5, "goal:govern": 5, "role:policy": 3, "worry:data": 2, "worry:attack": 2, "role:tech": 1,
  },
  builder: { "role:tech": 3, "feel:daily": 3, "feel:dabbling": 1, "goal:work": 1, "worry:attack": 1, "time:180": 1 },
};

function score(w: Weights, a: Answers): number {
  let s = 0;
  for (const q of QUESTIONS) s += w[`${q.id}:${a[q.id]}`] ?? 0;
  return s;
}

/** The learner's type: highest weighted score; ties go to the more cautious type (declaration order). */
export function classify(a: Answers): LearnerType {
  // Someone who says they're uneasy gets the gentle path whatever else they say.
  if (a.feel === "uneasy") return TYPES.careful;
  let best: TypeId = "curious";
  let bestScore = -1;
  for (const id of Object.keys(TYPE_WEIGHTS) as TypeId[]) {
    const s = score(TYPE_WEIGHTS[id], a);
    if (s > bestScore) [best, bestScore] = [id, s];
  }
  return TYPES[best];
}

// ─── Learning journeys ──────────────────────────────────────────────────────

export type JourneyStep = {
  key: string;
  /** module code in The List */
  code: string;
  /** resource title prefix; absent = the module as a whole */
  res?: string;
  /** what the learner actually does, in their words */
  label: string;
  min: number;
  /** keys of steps that come first (the tree's parents) */
  after?: string[];
  /** optional deeper step: shown, not counted toward completion */
  deeper?: boolean;
};

export type Journey = {
  id: string;
  title: string;
  promise: string;
  /** why someone would pick this one */
  forWhom: string;
  glyph: string;
  hue: number;
  /** gentle = safe as a very first journey */
  gentle?: boolean;
  fit: Weights;
  /** extra fit for these learner types */
  types: Partial<Record<TypeId, number>>;
  steps: JourneyStep[];
};

export const JOURNEYS: Journey[] = [
  {
    id: "first-steps",
    title: "AI without the jargon",
    promise: "Twenty minutes to know what everyone’s actually talking about.",
    forWhom: "For anyone who nods along in meetings and would rather not.",
    glyph: "✦",
    hue: 160,
    gentle: true,
    fit: { "feel:uneasy": 6, "feel:lost": 6, "goal:understand": 4, "worry:none": 1, "time:15": 1 },
    types: { careful: 4, curious: 4 },
    steps: [
      { key: "a", code: "PRE", res: "Large Language Models explained briefly", label: "Watch a short, calm explanation of what a language model is", min: 8 },
      { key: "b", code: "PRE", res: "Foundation Models", label: "Two minutes on “foundation models”, the word you’ll hear next", min: 2 },
      { key: "c", code: "PRE", res: "Sort the terms", label: "Sort AI, model, assistant and agent into place", min: 10, after: ["a", "b"] },
      { key: "d", code: "D1-A", res: "What can the assistant see", label: "Work out what an assistant can and can’t see", min: 10, after: ["c"] },
      { key: "e", code: "PRE", res: "The arrival of AGI", label: "The big-picture debate, when you’re ready for it", min: 48, after: ["c"], deeper: true },
    ],
  },
  {
    id: "truth",
    title: "Is it telling the truth?",
    promise: "Learn to tell fact from fluent fabrication in an afternoon.",
    forWhom: "For anyone who has been handed an AI answer and wondered.",
    glyph: "?",
    hue: 200,
    gentle: true,
    fit: { "worry:fooled": 8, "feel:uneasy": 2, "feel:dabbling": 2, "goal:understand": 2, "goal:work": 2 },
    types: { careful: 2, practical: 2, curious: 1 },
    steps: [
      { key: "a", code: "PRE", res: "Large Language Models explained briefly", label: "See why a model sounds sure even when it isn’t", min: 8 },
      { key: "b", code: "D1-A", res: "Fact, fluency or fabrication", label: "Fact, fluency or fabrication? Judge four real outputs", min: 10, after: ["a"] },
      { key: "c", code: "D1-A", res: "Which stage built this", label: "Match five behaviours to the training stage that made them", min: 10, after: ["a"] },
      { key: "d", code: "D1-A", res: "Red-pen three answers", label: "Red-pen three answers: claim, evidence, what’s missing", min: 20, after: ["b", "c"] },
      { key: "e", code: "D1-A", res: "Intro to Large Language Models", label: "The full mechanism, in an hour", min: 60, after: ["d"], deeper: true },
    ],
  },
  {
    id: "desk",
    title: "Make it useful at your desk",
    promise: "Better requests, better checking, fewer surprises.",
    forWhom: "For people who want real help with real tasks this week.",
    glyph: "✎",
    hue: 42,
    gentle: true,
    fit: { "goal:work": 8, "feel:dabbling": 3, "feel:daily": 3, "role:service": 2, "role:people": 2, "time:15": 1 },
    types: { practical: 5, curious: 2 },
    steps: [
      { key: "a", code: "PRE", res: "Sort the terms", label: "Get the four words straight: AI, model, assistant, agent", min: 10 },
      { key: "b", code: "D1-A", res: "What can the assistant see", label: "Learn what the assistant can actually see of your situation", min: 10, after: ["a"] },
      { key: "c", code: "D1-B", res: "Rewrite the request", label: "Rewrite a request: context, task, limits, example, check", min: 10, after: ["b"] },
      { key: "d", code: "D1-D", res: "What not to paste", label: "Five snippets: which ones must never go in a prompt", min: 10, after: ["b"] },
      { key: "e", code: "D1-A", res: "Red-pen three answers", label: "Check the answer before you use it", min: 20, after: ["c", "d"] },
    ],
  },
  {
    id: "data-law",
    title: "Data, privacy and the law",
    promise: "Know what’s safe to put in, and why, before anyone asks.",
    forWhom: "For anyone handling personal data, contracts or other people’s work.",
    glyph: "⊘",
    hue: 300,
    gentle: true,
    fit: { "worry:data": 8, "role:policy": 4, "goal:protect": 3, "goal:work": 1, "role:people": 2 },
    types: { guardian: 4, practical: 1, careful: 1 },
    steps: [
      { key: "a", code: "D1-A", res: "What can the assistant see", label: "Where your words go once you press enter", min: 10 },
      { key: "b", code: "D1-D", res: "What not to paste", label: "What not to paste: five snippets", min: 10, after: ["a"] },
      { key: "c", code: "D1-D", res: "EU AI Act", label: "The EU AI Act, from the official overview", min: 20, after: ["b"] },
      { key: "d", code: "D1-D", res: "AI system development: the CNIL", label: "The CNIL’s GDPR recommendations, in practice", min: 20, after: ["b"] },
      { key: "e", code: "D1-E", res: "Can I put this into AI", label: "Copyright and licences: four cases", min: 25, after: ["c", "d"] },
    ],
  },
  {
    id: "hype",
    title: "See through the hype",
    promise: "Why 10× output rarely means 10× results, and what does.",
    forWhom: "For anyone asked to believe a big number.",
    glyph: "¤",
    hue: 20,
    fit: { "worry:hype": 8, "goal:decide": 3, "role:money": 3, "role:lead": 2, "goal:understand": 1 },
    types: { decider: 4, careful: 1 },
    steps: [
      { key: "a", code: "D2-A", res: "Start from the decision", label: "Start from the decision, not the model", min: 5 },
      { key: "b", code: "D2-A", res: "The AI ROI Problem", label: "Why individual gains don’t add up on their own", min: 3 },
      { key: "c", code: "D2-A", res: "The AI Productivity Paradox", label: "The productivity paradox, properly", min: 60, after: ["b"] },
      { key: "d", code: "D2-B", res: "Run the six-question script", label: "Run six questions against a real pitch", min: 30, after: ["a", "c"] },
    ],
  },
  {
    id: "agents",
    title: "Agents, without the sci-fi",
    promise: "What an agent really is, what it can do, and where to put the limits.",
    forWhom: "For anyone told “agents” will change everything by next quarter.",
    glyph: "↻",
    hue: 240,
    fit: { "role:tech": 4, "feel:daily": 3, "goal:decide": 2, "goal:work": 2, "time:180": 2 },
    types: { builder: 5, decider: 1, practical: 1 },
    steps: [
      { key: "a", code: "PRE", res: "Sort the terms", label: "Assistant or agent? Get the difference straight", min: 10 },
      { key: "b", code: "D1-C", res: "How we build effective agents", label: "How effective agents are actually built", min: 15, after: ["a"] },
      { key: "c", code: "D1-C", res: "Name the unit of work", label: "Name the unit of work", min: 15, after: ["b"] },
      { key: "f", code: "D2-A", res: "The Agent Shift", label: "Managing AI like a team member", min: 3, after: ["b"] },
      { key: "d", code: "D1-C", res: "Give an assistant actions, and limits", label: "Give an assistant actions, and limits", min: 12, after: ["c"] },
      { key: "e", code: "D1-C", res: "A document that gives orders", label: "A document that gives orders: prompt injection", min: 10, after: ["d"] },
    ],
  },
  {
    id: "mechanism",
    title: "How it really works",
    promise: "Enough mechanism to judge the tools, not just use them.",
    forWhom: "For people who won’t trust what they can’t explain.",
    glyph: "⚙",
    hue: 220,
    fit: { "role:tech": 5, "feel:daily": 2, "time:180": 3, "time:60": 1, "goal:understand": 1 },
    types: { builder: 5, guardian: 1 },
    steps: [
      { key: "a", code: "D1-A", res: "Intro to Large Language Models", label: "One hour on how a language model is made", min: 60 },
      { key: "b", code: "D1-A", res: "Which stage built this", label: "Which training stage built this behaviour?", min: 10, after: ["a"] },
      { key: "c", code: "D1-B", res: "What is Retrieval-Augmented Generation", label: "RAG, in six minutes", min: 6, after: ["a"] },
      { key: "d", code: "D1-B", res: "Closest in meaning", label: "Embeddings by hand: closest in meaning", min: 8, after: ["c"] },
      { key: "e", code: "D1-B", res: "Choose the lever", label: "Prompt, RAG, fine-tune or a bigger model?", min: 10, after: ["b", "d"] },
      { key: "f", code: "D1-C", res: "Intro to LLMs", label: "Tool use and security, from the source", min: 60, after: ["e"], deeper: true },
    ],
  },
  {
    id: "buying",
    title: "Buy AI without getting burned",
    promise: "Question a vendor, or your own IT, like someone who knows.",
    forWhom: "For anyone who signs, scopes or approves the spend.",
    glyph: "◈",
    hue: 35,
    fit: { "role:money": 8, "goal:decide": 4, "worry:hype": 3, "role:lead": 2 },
    types: { decider: 4 },
    steps: [
      { key: "a", code: "D1-B", res: "What is Retrieval-Augmented Generation", label: "What “we use RAG” actually means", min: 6 },
      { key: "b", code: "D1-B", res: "Choose the lever", label: "Which lever does this problem need?", min: 10, after: ["a"] },
      { key: "c", code: "D2-A", res: "The AI ROI Problem", label: "Where the return actually comes from", min: 3 },
      { key: "d", code: "D2-B", res: "Run the six-question script", label: "Six questions for any pitch", min: 30, after: ["b", "c"] },
      { key: "e", code: "D2-D", res: "Approve, refuse", label: "Approve, refuse, or approve with conditions", min: 20, after: ["d"] },
    ],
  },
  {
    id: "first-use",
    title: "Find your first real use",
    promise: "One candidate use for your own unit, on one page, by the end.",
    forWhom: "For leaders and teams who want something concrete, not a strategy deck.",
    glyph: "▲",
    hue: 50,
    fit: { "goal:decide": 6, "role:lead": 4, "role:service": 4, "goal:work": 2, "time:60": 1, "time:180": 1 },
    types: { decider: 4, practical: 2 },
    steps: [
      { key: "a", code: "D2-A", res: "Start from the decision", label: "Start from the decision, not the model", min: 5 },
      { key: "b", code: "D2-A", res: "Which tasks go, which stay", label: "One role, eight tasks: which go, which stay", min: 10, after: ["a"] },
      { key: "c", code: "D1-B", res: "Choose the lever", label: "Choose the right lever for it", min: 10, after: ["a"] },
      { key: "d", code: "D2-C", res: "One page per candidate use", label: "Write one page for one candidate use", min: 40, after: ["b", "c"] },
      { key: "e", code: "30D", res: "Commit to the 30-day plan", label: "Commit to thirty days of practice", min: 10, after: ["d"] },
    ],
  },
  {
    id: "govern",
    title: "Govern it without blocking it",
    promise: "Rules people follow, because they make the right thing easy.",
    forWhom: "For people who write policy, approve projects or answer to a board.",
    glyph: "☷",
    hue: 270,
    fit: { "goal:govern": 8, "role:policy": 4, "role:lead": 2, "worry:data": 2, "worry:jobs": 1 },
    types: { guardian: 5, decider: 1 },
    steps: [
      { key: "a", code: "D1-D", res: "EU AI Act", label: "What the EU AI Act asks of you", min: 20 },
      { key: "b", code: "D1-D", res: "What not to paste", label: "The everyday risk: what not to paste", min: 10 },
      { key: "c", code: "D2-A", res: "Is the data fair", label: "Is the data fair to everyone? Four findings", min: 10, after: ["a"] },
      { key: "e", code: "D2-C", res: "One page per candidate use", label: "What a good proposal looks like, from the other side", min: 40, after: ["a"] },
      { key: "d", code: "D2-D", res: "Approve, refuse", label: "Approve, refuse, or approve with conditions", min: 20, after: ["b", "c", "e"] },
    ],
  },
  {
    id: "security",
    title: "Security at machine speed",
    promise: "What changes when attackers, and defenders, have AI too.",
    forWhom: "For anyone responsible for systems, continuity or incident response.",
    glyph: "⚡",
    hue: 0,
    fit: { "worry:attack": 8, "goal:protect": 5, "role:tech": 3, "role:service": 1 },
    types: { guardian: 3, builder: 2 },
    steps: [
      { key: "a", code: "D1-F", res: "What's Really Going on", label: "Three minutes on why everything keeps going down", min: 3 },
      { key: "b", code: "D1-F", res: "The State of the Cyber Nation", label: "The NCSC’s view this year (first 15 minutes)", min: 15, after: ["a"] },
      { key: "c", code: "D1-F", res: "ENISA", label: "ENISA on cybersecurity in the frontier-AI era", min: 20, after: ["a"] },
      { key: "d", code: "D1-C", res: "A document that gives orders", label: "A document that gives orders: the new attack", min: 10, after: ["b"] },
      { key: "e", code: "D1-G", label: "Going deeper: autonomy in cyber conflict", min: 60, after: ["c", "d"], deeper: true },
    ],
  },
  {
    id: "people",
    title: "People, fairness and jobs",
    promise: "What changes for whom, and how to keep it fair.",
    forWhom: "For anyone who looks after people, roles or public trust.",
    glyph: "♥",
    hue: 340,
    gentle: true,
    fit: { "worry:jobs": 8, "role:people": 5, "role:lead": 2, "goal:govern": 1, "feel:uneasy": 1 },
    types: { careful: 2, guardian: 1, decider: 1 },
    steps: [
      { key: "a", code: "D2-A", res: "The Agent Shift", label: "Managing AI like a team member", min: 3 },
      { key: "b", code: "D2-A", res: "Which tasks go, which stay", label: "One role, eight tasks: which go, which stay", min: 10, after: ["a"] },
      { key: "c", code: "D2-A", res: "Is the data fair", label: "Is the data fair to everyone? Four findings", min: 10, after: ["a"] },
      { key: "d", code: "D1-D", res: "EU AI Act", label: "Where the EU AI Act protects people", min: 20, after: ["c"] },
      { key: "e", code: "D2-D", res: "Approve, refuse", label: "Make the call, with conditions", min: 20, after: ["b", "d"] },
    ],
  },
];

export const JOURNEY_BY_ID = new Map(JOURNEYS.map((j) => [j.id, j]));

export type RankedJourney = { journey: Journey; fit: number; reason: string };

/**
 * Every journey ranked for this learner. A careful or curious learner is always
 * given a gentle journey first, so the first thing they meet is safe ground.
 */
export function rankJourneys(a: Answers, type: LearnerType = classify(a)): RankedJourney[] {
  const ranked = JOURNEYS.map((j) => ({
    journey: j,
    fit: score(j.fit, a) + (j.types[type.id] ?? 0),
    reason: reasonFor(j, a),
  })).sort((x, y) => y.fit - x.fit || JOURNEYS.indexOf(x.journey) - JOURNEYS.indexOf(y.journey));

  if (type.id === "careful" || type.id === "curious") {
    const i = ranked.findIndex((r) => r.journey.gentle);
    if (i > 0) ranked.unshift(...ranked.splice(i, 1));
  }
  return ranked;
}

function reasonFor(j: Journey, a: Answers): string {
  const hits = QUESTIONS.map((q) => ({ q, w: j.fit[`${q.id}:${a[q.id]}`] ?? 0 }))
    .filter((x) => x.w > 0 && x.q.id !== "time")
    .sort((x, y) => y.w - x.w);
  const top = hits[0];
  if (!top) return "A good next step once your first journeys are done.";
  const label = optionLabel(top.q.id, a[top.q.id]).toLowerCase();
  switch (top.q.id) {
    case "feel": return `Because you said “${label}”.`;
    case "role": return `Because your work is “${label}”.`;
    case "goal": return `Because you want to “${label}”.`;
    case "worry": return `Because \u201c${label}\u201d is on your mind.`;
    default: return "";
  }
}

export function journeyMinutes(j: Journey): number {
  return j.steps.filter((s) => !s.deeper).reduce((t, s) => t + s.min, 0);
}

/** "about 2 weeks" at the learner's weekly time. */
export function paceLabel(minutes: number, a: Answers): string {
  const perWeek = Number(a.time) || 60;
  const weeks = minutes / perWeek;
  if (weeks <= 1) return "this week";
  if (weeks <= 1.5) return "about a week";
  return `about ${Math.round(weeks)} weeks`;
}

// ─── Learning trees ─────────────────────────────────────────────────────────

/**
 * The List as a tree: which modules lean on which. Used to draw the whole
 * programme as one tree on the You page.
 */
export const MODULE_PREREQS: Record<string, string[]> = {
  PRE: [],
  "D1-A": ["PRE"],
  "D1-B": ["D1-A"],
  "D1-C": ["D1-B"],
  "D1-D": ["D1-A"],
  "D1-E": ["D1-D"],
  "D1-F": ["D1-C"],
  "D1-G": ["D1-F"],
  "D2-A": ["D1-A"],
  "D2-B": ["D1-B", "D2-A"],
  "D2-C": ["D2-A"],
  "D2-D": ["D1-D", "D2-C"],
  "30D": ["D2-C"],
};

/** Layers a DAG by longest path from a root. Unknown parents are ignored. */
export function layer<T extends { key: string; after?: string[] }>(items: T[]): T[][] {
  const by = new Map(items.map((i) => [i.key, i]));
  const depth = new Map<string, number>();
  const d = (k: string, seen = new Set<string>()): number => {
    if (depth.has(k)) return depth.get(k)!;
    if (seen.has(k)) return 0;
    seen.add(k);
    const parents = (by.get(k)?.after ?? []).filter((p) => by.has(p));
    const v = parents.length ? 1 + Math.max(...parents.map((p) => d(p, seen))) : 0;
    depth.set(k, v);
    return v;
  };
  const layers: T[][] = [];
  for (const i of items) (layers[d(i.key)] ??= []).push(i);
  return layers.filter(Boolean);
}

// ─── Storage keys ───────────────────────────────────────────────────────────

/** Answers kept on the learner's own device until they sign in (then on their account). */
export const LOCAL_KEY = "learnai.you.v1";
