import "../styles.css";
import "./style.css";
import { decode, formatCount } from "../state";
import { el } from "../ui";
import { drawDirection, drawFigure } from "./diagrams";
import { gears, primes, lines, lineNames, orbitTooth, reading } from "./readings";

const settings = decode(location.hash).settings;
if (settings.light) {
  document.documentElement.dataset.theme = "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#f0f3f8");
}
const format = (n: number) => formatCount(n, settings.dozenal);
el("app").innerHTML = `
  <main class="explorer">
    <header class="ex-header">
      <a id="return" class="ex-back" href="../"><span aria-hidden="true">←</span> Calculator</a>
      <h1>Prime explorer</h1>
    </header>
    <aside class="ex-rail" aria-label="Explorer controls">
      <div class="ex-inputs">
        <label for="prime">Split prime <i>p</i></label><select id="prime"></select>
        <label for="prime-gear">Gear prime <i>q</i></label><select id="prime-gear"></select>
      </div>
      <fieldset><legend>Direction ring</legend>
        <label><input type="checkbox" id="mirrors" checked> Mirror teeth</label>
        <label><input type="checkbox" id="subgroups" checked> Subgroup outlines</label>
        <label><input type="checkbox" id="classes"> Highlight matching directions</label>
        <ul class="ex-key"><li><i class="brass"></i>Family b · triangle</li><li><i class="copper"></i>Family a · alternating mirror teeth</li></ul>
      </fieldset>
      <details class="ex-guide"><summary>Reading the rings</summary>
        <p>The sample contains all 80 primes of the form 3n + 1 up to 1,000. Each determines a direction in a hexagonal lattice.</p>
        <p>The outer ring has one tick per direction modulo q. Its hexagon joins the six mirror directions. Its triangle joins the three family b directions. The mint arc counts from the preceding family b tooth to the prime.</p>
        <p>The inner ring groups three directions into one tooth. Highlight matching directions to see those three outer teeth connected by a dashed triangle. Its gear advances k teeth per tip. The highlighted arc shows the next step.</p>
      </details>
    </aside>
    <section class="ex-instrument" aria-label="Gear readings">
      <div class="ex-metrics" aria-live="polite">
        <div><span>Lobes</span><strong id="prime-lobes"></strong></div>
        <div><span>Trips</span><strong id="prime-trips"></strong></div>
        <div><span>Teeth to close</span><strong id="prime-total"></strong></div>
      </div>
      <div class="ex-plots">
        <figure><figcaption>Direction ring <span id="outer-count"></span></figcaption>
          <canvas id="outer" role="img" aria-label="Outer direction ring" aria-describedby="outer-desc"></canvas>
          <p id="outer-desc"></p>
        </figure>
        <figure><figcaption>Inner orbit <span id="inner-count"></span></figcaption>
          <canvas id="figure" role="img" aria-label="Spirograph with the ordered lobe tips" aria-describedby="inner-desc cursor"></canvas>
          <p id="inner-desc"></p>
        </figure>
      </div>
      <div class="ex-clock">
        <button id="previous" aria-label="Previous tip">←</button>
        <button id="next">Next tip <span aria-hidden="true">→</span></button>
        <output id="cursor" aria-live="polite"></output>
      </div>
      <section class="ex-record">
        <h2>Prime readout <small>EXACT</small></h2>
        <p id="generator"></p><p id="division"></p>
        <details id="line-details"><summary>Six lattice lines</summary><dl id="lines"></dl><p>V is three times the product of the six line values. T is the trace of the sixth power of the generator. Together they satisfy T² + 3V² = 4p⁶.</p></details>
      </section>
    </section>
  </main>`;
el<HTMLAnchorElement>("return").hash = location.hash;
const selectP = el<HTMLSelectElement>("prime"), selectQ = el<HTMLSelectElement>("prime-gear");
const mirrors = el<HTMLInputElement>("mirrors"), subgroups = el<HTMLInputElement>("subgroups");
const classes = el<HTMLInputElement>("classes");
const direction = el<HTMLCanvasElement>("outer"), figure = el<HTMLCanvasElement>("figure");
const previous = el<HTMLButtonElement>("previous"), next = el<HTMLButtonElement>("next");
const params = new URLSearchParams(location.search);
for (const { p } of primes) selectP.add(new Option(String(p), String(p)));
for (const { q } of gears) selectQ.add(new Option(String(q), String(q)));
selectP.value = String(primes.find(({ p }) => p === Number(params.get("p")))?.p ?? 13);
selectQ.value = String(gears.find(({ q }) => q === Number(params.get("q")))?.q ?? 17);
let step = Number(params.get("step"));
if (!Number.isSafeInteger(step) || step < 0) step = 0;

function update() {
  const prime = primes[selectP.selectedIndex], gearIndex = selectQ.selectedIndex, gear = gears[gearIndex];
  const r = reading(prime, gearIndex);
  const ring = gear.teeth / 3;
  step %= r?.lobes ?? 1;
  const values = lines(prime);
  const text = (id: string, value: string) => { el(id).textContent = value; };
  const row = Math.min(...values), rowIndex = values.indexOf(row);
  text("prime-lobes", r ? format(r.lobes) : "—");
  text("prime-trips", r ? format(r.trips) : "—");
  text("prime-total", r ? format(r.total) : "—");
  text("outer-count", format(gear.teeth) + " teeth");
  text("inner-count", format(ring) + " teeth");
  text("generator", `Generator (u, v) = (${prime.u}, ${prime.v}). Its norm is ${prime.u}² − ${prime.u} × ${prime.v} + ${prime.v}² = ${prime.p}. Smallest line ${lineNames[rowIndex]} = ${row}, family ${rowIndex < 3 ? "b" : "a"}. V = ${prime.V} and T = ${prime.T}.`);
  const rows = values.flatMap((value, i) => {
    const label = document.createElement("dt"), number = document.createElement("dd");
    label.textContent = lineNames[i]; number.textContent = String(value);
    if (r?.mirrorLine === i) number.textContent += ` · divisible by ${gear.q}`;
    return [label, number];
  });
  el("lines").replaceChildren(...rows);
  if (r) {
    text("outer-desc", `Prime ${prime.p} lands on outer tooth j = ${r.j}.`);
    text("inner-desc", r.k === 0
      ? "Inner tooth k = 0. The orbit is one stationary point."
      : `Inner tooth k = ${r.j} mod ${ring} = ${r.k}. Each tip advances ${r.k} ${r.k === 1 ? "tooth" : "teeth"}.`);
    const mirror = r.mirrorLine < 0 ? `${gear.q} does not divide V.`
      : `The mirror tooth belongs to family ${r.mirrorLine < 3 ? "b" : "a"}. Gear prime ${gear.q} divides ${lineNames[r.mirrorLine]} = ${values[r.mirrorLine]} and therefore V.`;
    text("division", mirror + ` Inner tooth ${r.k} is ${r.k % 2 ? "odd" : "even"}, so ${prime.p} is ${r.k % 2 ? "a nonsquare" : "a square"} modulo ${gear.q}.`);
    const tooth = orbitTooth(step, r.k, ring), nextTooth = orbitTooth(step + 1, r.k, ring);
    text("cursor", r.k === 0 ? "Stationary at tooth 0" : `Step ${step} of ${r.lobes} · tooth ${tooth} → ${nextTooth}`);
  } else {
    text("outer-desc", `Here p = q = ${prime.p}. A gear has no direction for its own prime.`);
    text("inner-desc", "An undefined direction has no inner tooth or figure.");
    text("division", "Choose another gear to read this prime’s direction.");
    text("cursor", "No tip to advance");
  }
  previous.disabled = next.disabled = !r || r.k === 0;
  drawDirection(direction, gear, r, mirrors.checked, subgroups.checked, classes.checked);
  drawFigure(figure, gear, r, step);
}
function syncSelection() {
  const url = new URL(location.href);
  url.searchParams.set("p", selectP.value);
  url.searchParams.set("q", selectQ.value);
  if (step) url.searchParams.set("step", String(step)); else url.searchParams.delete("step");
  history.replaceState(null, "", url);
}
for (const select of [selectP, selectQ]) select.onchange = () => { step = 0; update(); syncSelection(); };
mirrors.onchange = subgroups.onchange = classes.onchange = update;
function advance(delta: number) {
  const r = reading(primes[selectP.selectedIndex], selectQ.selectedIndex);
  if (!r || !r.k) return;
  step = (step + r.lobes + delta) % r.lobes;
  update();
  syncSelection();
}
next.onclick = () => advance(1);
previous.onclick = () => advance(-1);
new ResizeObserver(update).observe(el("outer").parentElement!);
document.fonts.ready.then(update);
update();
