// A small version of the constrained decoder from Call Me Maybe.
// At every step the current state decides which tokens are allowed.
// The highest-scoring allowed token wins, whatever the model prefers.

export type StateName = "Function name" | "Parameter name" | "Value" | "Done";

export interface Candidate {
  text: string;
  score: number; // 0 to 1, made up for this demo
  allowed: boolean;
}

export interface Step {
  state: StateName;
  candidates: Candidate[];
  picked: string;
  output: string; // text generated before this step
}

export interface Param {
  name: string;
  value: string[]; // tokens of the value
  type: "number" | "string";
}

export interface Example {
  prompt: string;
  fn: string[];
  params: Param[];
}

// The function names the model may call, already split into tokens.
export const FUNCTIONS: string[][] = [
  ["fn_", "add", "_numbers"],
  ["fn_", "greet"],
  ["fn_", "reverse", "_string"],
  ["fn_", "get", "_square", "_root"],
];

// Tokens a small model likes to say when nobody stops it.
const CHATTER = ["Sure", "The", "Here", "answer", "is"];

/** Tokens that continue at least one of the options after `prefix`. */
export function validNext(options: string[][], prefix: string[]): string[] {
  const next = options
    .filter((o) => o.length > prefix.length && prefix.every((t, i) => t === o[i]))
    .map((o) => o[prefix.length]);
  return [...new Set(next)];
}

/** Rank the candidates: the model's favourite is often a blocked token. */
function rank(target: string, allowed: string[], step: number): Candidate[] {
  const blocked = [CHATTER[step % 5], CHATTER[(step + 2) % 5], CHATTER[(step + 3) % 5]];
  const others = allowed.filter((t) => t !== target).slice(0, 2);
  const list: Candidate[] = [
    { text: blocked[0], score: 0.88 - (step % 3) * 0.07, allowed: false },
    { text: target, score: 0.66 - (step % 2) * 0.08, allowed: true },
    { text: blocked[1], score: 0.45, allowed: false },
    ...others.map((text, i) => ({ text, score: 0.3 - i * 0.11, allowed: true })),
    { text: blocked[2], score: 0.12, allowed: false },
  ];
  return list.sort((a, b) => b.score - a.score).slice(0, 5);
}

/** The best token among those the state allows. */
export function pick(candidates: Candidate[]): string {
  const best = candidates.filter((c) => c.allowed).sort((a, b) => b.score - a.score)[0];
  if (!best) throw new Error("No allowed token: generation is stuck");
  return best.text;
}

/** Run the whole state machine for one example. */
export function decode(ex: Example): Step[] {
  const steps: Step[] = [];
  let output = "";

  const add = (state: StateName, target: string, allowed: string[]) => {
    const candidates = rank(target, allowed, steps.length);
    const picked = pick(candidates);
    steps.push({ state, candidates, picked, output });
    output += picked;
  };

  ex.fn.forEach((token, i) => add("Function name", token, validNext(FUNCTIONS, ex.fn.slice(0, i))));
  output += "(";

  ex.params.forEach((p, i) => {
    if (i > 0) output += ", ";
    add("Parameter name", p.name, [p.name]);
    output += "=";
    p.value.forEach((token) => {
      const allowed = p.type === "number" ? [token, "7", "0"] : [token];
      add("Value", token, [...new Set(allowed)]);
    });
  });

  output += ")";
  steps.push({ state: "Done", candidates: [], picked: "", output });
  return steps;
}

/** The final JSON, with numbers as real numbers. */
export function toJson(ex: Example): string {
  const parameters = Object.fromEntries(
    ex.params.map((p) => {
      const text = p.value.join("");
      return [p.name, p.type === "number" ? Number(text) : text];
    }),
  );
  return JSON.stringify({ name: ex.fn.join(""), parameters });
}
