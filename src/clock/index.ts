import { pose, sample, TAU } from "../geometry";
import { counts } from "../math";
import { inks, type Settings } from "../model";
import { formatCount } from "../state";
import "./style.css";

function primeFactors(value: number) {
  const factors: number[] = [];
  for (let divisor = 2; divisor * divisor <= value; divisor++) {
    while (value % divisor === 0) {
      factors.push(divisor);
      value /= divisor;
    }
  }
  if (value > 1) factors.push(value);
  return factors;
}

export function factorView(settings: Settings) {
  const { plate, gear, dozenal } = settings;
  const { factor } = counts(plate, gear);
  const f = (n: number) => formatCount(n, dozenal);
  const shared = primeFactors(factor).map(f).join(" × ");
  function row(label: string, value: number) {
    const rest = primeFactors(value / factor).map(f).join(" × ");
    const terms = [shared && '<mark>' + shared + '</mark>', rest].filter(Boolean);
    return '<div><dt>' + label + '</dt><dd>' + f(value) + ' = ' + terms.join(" × ") + '</dd></div>';
  }
  return '<dl class="factor-rows">' + row("Plate", plate) + row("Gear", gear) + '</dl><p>' +
    (shared ? 'The highlighted primes occur in both counts. Their product is ' + f(factor) + '.'
      : 'The two counts share no prime factors, so their greatest common divisor is 1.') + '</p>';
}

export function cycleTooth(k: number, total: number) {
  const residue = ((k % total) + total) % total;
  return residue === 0 && k > 0 ? total : residue;
}

export const clockBody = `
  <div class="tooth-clock">
    <canvas width="720" height="720" aria-hidden="true"></canvas>
    <div class="hand-readings">
      <span><i></i>Plate tooth <b data-plate></b></span>
      <span><i></i>Gear tooth <b data-gear></b></span>
    </div>
    <label for="clock-position">Teeth rolled <output id="clock-tooth" for="clock-position"></output></label>
    <input type="range" id="clock-position" min="0" step="1">
    <div class="clock-steps">
      <button type="button" data-back aria-label="Previous tooth">−1 tooth</button>
      <button type="button" data-forward aria-label="Next tooth">+1 tooth</button>
      <button type="button" data-tip>Next lobe tip</button>
    </div>
    <p data-explanation></p>
    <button type="button" class="primary" data-use>Use this position</button>
  </div>`;

// Draw the same normalized pen path as the instrument, with tooth zero at noon.
function drawClock(canvas: HTMLCanvasElement, s: Settings, points: Float64Array, tooth: number) {
  const c = canvas.getContext("2d")!;
  const size = canvas.width;
  const palette = getComputedStyle(canvas);
  const line = palette.getPropertyValue("--line");
  const ink = inks[s.ink][s.light ? 2 : 1];
  c.resetTransform();
  c.clearRect(0, 0, size, size);
  c.translate(size / 2, size / 2);
  c.scale(size / 2, size / 2);
  c.rotate(-Math.PI / 2);

  function ring(radius: number, teeth: number) {
    c.strokeStyle = line;
    c.lineWidth = 0.005;
    c.beginPath();
    c.arc(0, 0, radius, 0, TAU);
    c.stroke();
    c.beginPath();
    for (let j = 0; j < teeth; j++) {
      const angle = TAU * j / teeth;
      const x = Math.cos(angle), y = Math.sin(angle);
      const end = radius + (j === 0 ? 0.058 : 0.022);
      c.moveTo(radius * x, radius * y);
      c.lineTo(end * x, end * y);
    }
    c.stroke();
  }
  ring(0.91, s.plate);
  ring(0.77, s.gear);
  c.beginPath();
  for (let j = 0; j < points.length; j += 2) {
    const x = points[j] * 0.69, y = points[j + 1] * 0.69;
    if (j === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.strokeStyle = ink;
  c.globalAlpha = 0.55;
  c.lineWidth = 0.009;
  c.stroke();
  c.globalAlpha = 1;
  function hand(teeth: number, radius: number, color: string) {
    const angle = TAU * (tooth % teeth) / teeth;
    const x = radius * Math.cos(angle), y = radius * Math.sin(angle);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(x, y);
    c.strokeStyle = color;
    c.lineWidth = 0.014;
    c.stroke();
    c.beginPath();
    c.arc(x, y, 0.027, 0, TAU);
    c.fillStyle = color;
    c.fill();
  }
  hand(s.plate, 0.91, palette.getPropertyValue("--clock-plate"));
  hand(s.gear, 0.77, palette.getPropertyValue("--clock-gear"));
  const p = pose(s, tooth);
  c.beginPath();
  c.arc(p.x * 0.69, p.y * 0.69, 0.031, 0, TAU);
  c.fillStyle = ink;
  c.fill();
}

export function inspectClock(body: HTMLElement, s: Settings, k: number, use: (k: number) => void) {
  const { total, trips, lobes } = counts(s.plate, s.gear);
  const points = sample(s, total);
  const f = (n: number) => formatCount(n, s.dozenal);
  const slider = body.querySelector<HTMLInputElement>("input")!;
  const canvas = body.querySelector("canvas")!;
  const back = body.querySelector<HTMLButtonElement>("[data-back]")!;
  const forward = body.querySelector<HTMLButtonElement>("[data-forward]")!;
  const tip = body.querySelector<HTMLButtonElement>("[data-tip]")!;
  slider.max = String(total);
  let tooth = cycleTooth(k, total);
  function set(next: number) {
    tooth = next;
    slider.value = String(tooth);
    slider.setAttribute("aria-valuetext", f(tooth) + " of " + f(total) + " teeth");
    slider.style.setProperty("--fill", (100 * tooth / total) + "%");
    body.querySelector("output")!.textContent = f(tooth) + " / " + f(total);
    body.querySelector("[data-plate]")!.textContent = f(tooth % s.plate) + " / " + f(s.plate);
    body.querySelector("[data-gear]")!.textContent = f(tooth % s.gear) + " / " + f(s.gear);
    body.querySelector("[data-explanation]")!.textContent =
      (tooth === total ? "Both hands are home. " : "") +
      "The plate hand makes " + f(trips) + (trips === 1 ? " trip" : " trips") +
      " and the gear hand makes " + f(lobes) + " turns per pattern. Each gear turn reaches another lobe tip.";
    drawClock(canvas, s, points, tooth);
  }
  slider.oninput = () => set(slider.valueAsNumber);
  back.onclick = () => set((tooth === 0 ? total : tooth) - 1);
  forward.onclick = () => set((tooth === total ? 0 : tooth) + 1);
  tip.onclick = () => set(((tooth === total ? 0 : Math.floor(tooth / s.gear)) + 1) * s.gear);
  body.querySelector<HTMLButtonElement>("[data-use]")!.onclick = () => use(tooth);
  set(tooth);
}
