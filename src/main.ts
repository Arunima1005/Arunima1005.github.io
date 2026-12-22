import { decode, toJson, type Example, type StateName, type Step } from "./decoder.js";

// Prompts from the project's own test file.
const EXAMPLES: Example[] = [
  {
    prompt: "What is the sum of 2 and 3?",
    fn: ["fn_", "add", "_numbers"],
    params: [
      { name: "a", value: ["2"], type: "number" },
      { name: "b", value: ["3"], type: "number" },
    ],
  },
  {
    prompt: "Reverse the string 'hello'",
    fn: ["fn_", "reverse", "_string"],
    params: [{ name: "s", value: ["hello"], type: "string" }],
  },
  {
    prompt: "What is the square root of 16?",
    fn: ["fn_", "get", "_square", "_root"],
    params: [{ name: "a", value: ["1", "6"], type: "number" }],
  },
];

const STATES: StateName[] = ["Function name", "Parameter name", "Value", "Done"];
const STEP_MS = 1500;

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

const prompts = el<HTMLDivElement>("prompts");
const states = el<HTMLOListElement>("states");
const tokens = el<HTMLUListElement>("tokens");
const output = el<HTMLElement>("output");
const note = el<HTMLParagraphElement>("note");
const nextButton = el<HTMLButtonElement>("next");
const playButton = el<HTMLButtonElement>("play");

let example = EXAMPLES[0];
let steps: Step[] = decode(example);
let index = 1;
let timer: number | undefined;

function draw(): void {
  const step = steps[index];
  const done = step.state === "Done";

  prompts.querySelectorAll("button").forEach((b, i) => {
    b.setAttribute("aria-pressed", String(EXAMPLES[i] === example));
  });

  states.replaceChildren(
    ...STATES.map((name) => {
      const li = document.createElement("li");
      li.textContent = name;
      if (name === step.state) li.setAttribute("aria-current", "step");
      return li;
    }),
  );

  tokens.replaceChildren(
    ...step.candidates.map((c) => {
      const li = document.createElement("li");
      const word = document.createElement("code");
      const bar = document.createElement("i");
      const label = document.createElement("span");
      word.textContent = c.text;
      bar.style.width = `${Math.round(c.score * 100)}%`;
      const picked = c.allowed && c.text === step.picked;
      li.className = picked ? "picked" : c.allowed ? "allowed" : "blocked";
      label.textContent = picked ? "Picked" : c.allowed ? "Allowed" : "Blocked";
      li.append(word, bar, label);
      return li;
    }),
  );
  tokens.hidden = done;

  output.textContent = done ? toJson(example) : step.output + step.picked;
  note.textContent = done
    ? "Valid JSON. The program can now call the function."
    : step.candidates[0].allowed
      ? `“${step.picked}” has the best score and is allowed here.`
      : `The model prefers “${step.candidates[0].text}”, but it isn’t allowed here. “${step.picked}” is the best allowed token.`;
  nextButton.textContent = done ? "Start again" : "Next token";
}

function next(): void {
  index = (index + 1) % steps.length;
  draw();
  if (steps[index].state === "Done") stop();
}

function stop(): void {
  window.clearInterval(timer);
  timer = undefined;
  playButton.textContent = "Play";
}

function play(): void {
  if (steps[index].state === "Done") index = 0;
  draw();
  timer = window.setInterval(next, STEP_MS);
  playButton.textContent = "Pause";
}

EXAMPLES.forEach((ex) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = ex.prompt;
  button.addEventListener("click", () => {
    stop();
    example = ex;
    steps = decode(ex);
    index = 0;
    play();
  });
  prompts.append(button);
});

nextButton.addEventListener("click", () => {
  stop();
  next();
});
playButton.addEventListener("click", () => (timer === undefined ? play() : stop()));

draw();
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) play();
