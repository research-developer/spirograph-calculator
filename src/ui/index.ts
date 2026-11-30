import plus from "@phosphor-icons/core/assets/regular/plus.svg?raw";
import minus from "@phosphor-icons/core/assets/regular/minus.svg?raw";
import share from "@phosphor-icons/core/assets/regular/upload-simple.svg?raw";
import settings from "@phosphor-icons/core/assets/regular/gear-six.svg?raw";
import close from "@phosphor-icons/core/assets/regular/x.svg?raw";
import chevron from "@phosphor-icons/core/assets/regular/caret-down.svg?raw";
import { inks } from "../model";
export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
function stepper(id: string, label: string, unit = "") {
  return (
    '<div class="control-row"><label for="' +
    id +
    '">' +
    label +
    '</label><div class="stepper"><button id="' +
    id +
    '-less" aria-label="Decrease ' +
    label.toLowerCase() +
    '">' +
    minus +
    '</button><select id="' +
    id +
    '" aria-label="' +
    label +
    '"></select><button id="' +
    id +
    '-more" aria-label="Increase ' +
    label.toLowerCase() +
    '">' +
    plus +
    "</button></div>" +
    (unit ? '<span class="unit">' + unit + "</span>" : "") +
    "</div>"
  );
}
export const measurements = [
  ["lobes", "Lobes", "The number of identical petals in a complete pattern."],
  [
    "trips",
    "Trips",
    "How many times the gear travels around the plate before closing.",
  ],
  [
    "total",
    "Teeth to close",
    "How many teeth roll past the contact point before the pattern repeats.",
  ],
  [
    "factor",
    "Shared factor",
    "The largest whole number that divides both tooth counts.",
  ],
] as const;
export function mount() {
  el("app").innerHTML = `<main class="machine">
    <header class="brand"><img src="/wave-mark.png" alt="" width="58" height="58"><h1>Spirograph <br>Calculator</h1></header>
    <section class="readouts" aria-label="Pattern measurements">${measurements.map(([id, label, desc]) => `<button class="metric" id="metric-${id}" aria-label="${label}. ${desc}" title="${desc}"><strong id="${id}"></strong><span>${label}</span></button>`).join("")}</section>
    <nav class="tools" aria-label="Drawing tools"><button id="share" aria-label="Share drawing" title="Share drawing">${share}</button><button id="settings" aria-label="Settings" title="Settings">${settings}</button></nav>
    <aside class="rail" aria-label="Drawing controls">
      <section class="numbers">${stepper("plate", "Plate", "teeth")}${stepper("gear", "Gear", "teeth")}
        <p id="gear-reason" class="hint" hidden>The gear must be smaller than the plate.</p>
      </section>
      <section><div class="label-line"><label for="hole">Pen hole</label><span class="hole-preset"><select id="hole-preset" aria-label="Pen hole presets"></select>${chevron}</span></div><input id="hole" type="range" min="10" max="95" step="1" aria-label="Pen hole radius"></section>
      <section class="inks" aria-label="Ink color">${inks.map(([name], i) => `<button data-ink="${i}" title="${name} ink" aria-label="${name} ink" aria-pressed="false"><i></i></button>`).join("")}</section>
      <section class="mode-line"><button id="auto" type="button">Auto</button><button id="mode" role="switch" aria-label="Drag mode" aria-checked="false"><i></i></button><button type="button" id="drag">Drag</button></section>
      <section class="speed">${stepper("speed", "Speed")}</section>
      <div class="actions"><button class="primary" id="draw">Draw</button><div class="secondary"><button id="layer">New layer</button><span></span><button id="clear">Clear</button></div></div>
      <nav class="study-links" aria-label="Explore patterns"><button type="button" id="gear-study" aria-haspopup="dialog">Gear study</button><a id="prime-link" href="/primes/">Prime explorer</a></nav>
    </aside>
    <section class="plot-area" aria-label="Drawing workspace"><div class="plot" id="plot"><canvas id="grid" aria-hidden="true"></canvas><canvas id="archive" aria-hidden="true"></canvas><canvas id="mechanism" tabindex="0" aria-label="Spirograph drawing. In drag mode, move around the plate. Arrow keys step one tooth.">A geared drawing canvas. Focus here and press the arrow keys to roll one tooth.</canvas></div></section>
    <footer class="progress"><span id="progress-text"></span><progress id="progress" aria-label="Pattern progress"></progress><button type="button" id="open-clock">Tooth clock</button></footer>
    </main>
    <dialog id="dialog" aria-labelledby="dialog-title"><header><h2 id="dialog-title"></h2><button id="dismiss" aria-label="Close">${close}</button></header><div id="dialog-body"></div></dialog>
    <div id="notice" role="status" aria-live="polite"></div>`;
}
