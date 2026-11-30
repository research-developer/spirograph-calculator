import { sample } from "../geometry";
import { counts } from "../math";
import type { Settings } from "../model";
import { trace, viewport } from "../render";
import { formatCount } from "../state";
import { el } from "../ui";
import "./study.css";

const lessons = [
  {
    title: "Whole-number ratios",
    plate: 96,
    gear: 24,
    prompt: "How many gear lengths fit around this plate?",
  },
  {
    title: "Shared factors",
    plate: 105,
    gear: 30,
    prompt: "Look for the largest number that divides both tooth counts.",
  },
  {
    title: "Clean loops",
    plate: 120,
    gear: 40,
    prompt:
      "If the gear divides the plate evenly, when will the pen return to its start?",
  },
];
const target = { plate: 96, gear: 16 };

function plot(
  canvas: HTMLCanvasElement,
  settings: Settings,
  plate: number,
  gear: number,
) {
  const setup = { ...settings, plate, gear };
  const { total } = counts(plate, gear);
  // A fixed square backing store keeps the plotted geometry sharp at every card width.
  const view = { ...viewport(200, 200, 2), radius: 94 };
  canvas.width = canvas.height = view.width * view.dpr;
  trace(
    canvas.getContext("2d")!,
    view,
    setup,
    total,
    sample(setup, total),
    0,
    total,
    settings.light,
  );
}

export function openGearStudy(
  settings: Settings,
  showDialog: (title: string, html: string) => void,
  useGear: (gear: number) => void,
) {
  const f = (n: number) => formatCount(n, settings.dozenal);
  const unit = (n: number, name: string) =>
    f(n) + " " + name + (n === 1 ? "" : "s");
  const { plate } = settings;
  const maxStart = plate - 3;
  let firstGear = Math.min(maxStart, Math.max(12, settings.gear - 1));
  let lesson = 0;

  showDialog(
    "Gear study",
    `<div class="gear-study">
    <div class="study-modes" role="group" aria-label="Study mode">
      <button id="study-sweep" aria-pressed="true">Gear sweep</button>
      <button id="study-practice" aria-pressed="false">Practice</button>
    </div>
    <div id="study-content"></div>
  </div>`,
  );
  const content = el("study-content");
  const sweep = el("study-sweep");
  const practice = el("study-practice");

  function showSweep() {
    const gears = [firstGear, firstGear + 1, firstGear + 2];
    content.innerHTML = `<div class="study-heading">
      <h3>Plate ${f(plate)}</h3>
      <div class="study-paging" aria-label="Gear range">
        <button id="study-earlier" aria-label="Show smaller gears">←</button>
        <button id="study-later" aria-label="Show larger gears">→</button>
      </div>
    </div>
    <p>Select a pattern to use its gear in your drawing.</p>
    <div class="study-cards">${gears
      .map((gear) => {
        const { lobes, trips } = counts(plate, gear);
        return `<button class="study-card" data-study-gear="${gear}" aria-current="${gear === settings.gear}">
        <canvas aria-hidden="true"></canvas>
        <strong>Gear ${f(gear)}</strong>
        <span>${unit(lobes, "lobe")}</span><span>${unit(trips, "trip")}</span>
      </button>`;
      })
      .join("")}</div>`;
    for (const card of content.querySelectorAll<HTMLButtonElement>(
      "[data-study-gear]",
    )) {
      const gear = Number(card.dataset.studyGear);
      plot(card.querySelector("canvas")!, settings, plate, gear);
      card.onclick = () => useGear(gear);
    }
    for (const [id, delta] of [
      ["study-earlier", -3],
      ["study-later", 3],
    ] as const) {
      const button = el<HTMLButtonElement>(id);
      button.disabled = delta < 0 ? firstGear === 12 : firstGear === maxStart;
      button.onclick = () => {
        firstGear = Math.max(12, Math.min(maxStart, firstGear + delta));
        showSweep();
        const next = el<HTMLButtonElement>(id);
        (next.disabled
          ? el(delta < 0 ? "study-later" : "study-earlier")
          : next
        ).focus();
      };
    }
  }

  function countInput(id: string, label: string) {
    return `<label for="${id}">${label}<input id="${id}" type="text" required
      inputmode="${settings.dozenal ? "text" : "numeric"}" pattern="${settings.dozenal ? "[0-9aAbB]+" : "[0-9]+"}"
      maxlength="4" autocomplete="off" spellcheck="false"></label>`;
  }
  function entered(id: string) {
    return parseInt(el<HTMLInputElement>(id).value, settings.dozenal ? 12 : 10);
  }
  function showPractice() {
    content.innerHTML = `<label class="study-lesson" for="study-lesson">Lesson
      <select id="study-lesson">${[
        ...lessons.map((item) => item.title),
        "Find a gear pair",
      ]
        .map((title, i) => `<option value="${i}">${i + 1}. ${title}</option>`)
        .join("")}</select>
      </label><div id="study-task"></div>`;
    const menu = el<HTMLSelectElement>("study-lesson");
    menu.value = String(lesson);
    menu.onchange = () => {
      lesson = Number(menu.value);
      showTask();
    };
    showTask();
  }

  function showTask() {
    const challenge = lesson === lessons.length;
    const example = challenge ? target : lessons[lesson];
    const exact = counts(example.plate, example.gear);
    const prompt = challenge
      ? `Find any plate and gear that draw ${unit(exact.lobes, "lobe")} in ${unit(exact.trips, "trip")}.`
      : lessons[lesson].prompt;
    el("study-task").innerHTML =
      `<h3>${challenge ? "Match this pattern" : "Predict, then draw"}</h3>
      <p>${prompt}</p>
      ${
        challenge
          ? '<canvas class="study-figure" id="study-target" aria-label="Target pattern"></canvas>'
          : `<p class="study-pair">Plate ${f(example.plate)} · Gear ${f(example.gear)}</p>`
      }
      <form id="study-form">
        <div class="study-inputs">${
          challenge
            ? countInput("study-plate", "Plate teeth") +
              countInput("study-gear", "Gear teeth")
            : countInput("study-lobes", "Lobes") +
              countInput("study-trips", "Trips")
        }</div>
        ${settings.dozenal ? '<p class="study-base">Enter base-twelve digits, using A for ten and B for eleven.</p>' : ""}
        <button class="primary">${challenge ? "Check this pair" : "Draw and check"}</button>
      </form>
      <div id="study-result" role="status"></div>`;
    if (challenge)
      plot(el("study-target"), settings, example.plate, example.gear);
    const form = el<HTMLFormElement>("study-form");
    form.oninput = () => el("study-result").replaceChildren();
    form.onsubmit = (e) => {
      e.preventDefault();
      const result = el("study-result");
      let { plate, gear } = example;
      if (challenge) {
        plate = entered("study-plate");
        gear = entered("study-gear");
        if (plate < 24 || plate > 300 || gear < 12 || gear >= plate) {
          result.textContent = `Use a plate from ${f(24)} to ${f(300)} teeth and a gear from ${f(12)} up to one tooth below the plate.`;
          result.scrollIntoView({ block: "nearest" });
          return;
        }
      }
      const answer = counts(plate, gear);
      const correct = challenge
        ? answer.lobes === exact.lobes && answer.trips === exact.trips
        : entered("study-lobes") === answer.lobes &&
          entered("study-trips") === answer.trips;
      result.innerHTML = `<canvas class="study-figure" id="study-drawn" aria-label="Your completed pattern"></canvas><div></div>`;
      plot(el("study-drawn"), settings, plate, gear);
      result.lastElementChild!.innerHTML = `<h4>${correct ? (challenge ? "Matching pair" : "Correct prediction") : "Compare the result"}</h4>
        <p>The shared factor is ${f(answer.factor)}. Dividing the plate and gear by it gives
        ${f(plate)} ÷ ${f(answer.factor)} = ${unit(answer.lobes, "lobe")} and
        ${f(gear)} ÷ ${f(answer.factor)} = ${unit(answer.trips, "trip")}.</p>`;
      result.scrollIntoView({ block: "nearest" });
    };
  }

  sweep.onclick = () => {
    sweep.setAttribute("aria-pressed", "true");
    practice.setAttribute("aria-pressed", "false");
    showSweep();
  };
  practice.onclick = () => {
    practice.setAttribute("aria-pressed", "true");
    sweep.setAttribute("aria-pressed", "false");
    showPractice();
  };
  showSweep();
}
