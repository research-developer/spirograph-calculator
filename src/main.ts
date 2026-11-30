import "./styles.css";
import { downloadDrawing, exportSize } from "./export";
import { el, mount, measurements } from "./ui";
import { counts } from "./math";
import { clockBody, factorView, inspectClock } from "./clock";
import { openGearStudy } from "./study";
import {
  inks,
  gears,
  holes,
  plates,
  speeds,
  type Settings,
  type Speed,
  type Setup,
} from "./model";
import { sample } from "./geometry";
import { clear, gear, plate, resize, trace, viewport } from "./render";
import { animation, dragController } from "./interact";
import {
  decode,
  encode,
  formatCount,
  move,
  newLayer,
  resetTrace,
} from "./state";

mount();
let drawing = decode(location.hash),
  exact = counts(drawing.settings.plate, drawing.settings.gear);
const canvas = el<HTMLCanvasElement>("mechanism"),
  plot = el("plot");
const grid = el<HTMLCanvasElement>("grid"),
  archive = el<HTMLCanvasElement>("archive");
const buffer = document.createElement("canvas");
function context(surface: HTMLCanvasElement) {
  return surface.getContext("2d")!;
}
let view = viewport(1, 1, 1);
let points = sample(drawing.settings, exact.total);
let drawnLow = 0,
  drawnHigh = 0,
  playing = false,
  editingUrl = 0,
  noticeTimer = 0;
const f = (n: number) => formatCount(n, drawing.settings.dozenal);
const select = (id: string) => el<HTMLSelectElement>(id);
const button = (id: string) => el<HTMLButtonElement>(id);
const dialog = el<HTMLDialogElement>("dialog");

function syncUrl() {
  window.clearTimeout(editingUrl);
  editingUrl = 0;
  const hash = encode(drawing),
    url = location.pathname + location.search + (hash ? "#" + hash : "");
  el<HTMLAnchorElement>("prime-link").hash = hash;
  if (location.pathname + location.search + location.hash !== url)
    history.replaceState(null, "", url);
}
function delayedUrl() {
  if (!editingUrl) editingUrl = window.setTimeout(syncUrl, 180);
}
function notify(message: string) {
  const box = el("notice");
  box.textContent = message;
  box.classList.add("notice-shown");
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(
    () => box.classList.remove("notice-shown"),
    1800,
  );
}
function activeTrace(rebuild = false) {
  const { lo, hi, settings: s } = drawing,
    c = context(buffer),
    total = exact.total;
  const subdivisions = points.length / 2 - 1;
  // Commit only whole sampling intervals to the persistent ink. Between two
  // samples, the live pen tip is drawn on the temporary mechanism canvas.
  const full = hi - lo >= total;
  const toothSteps = !full && s.mode === "drag";
  const segmentTotal = toothSteps
    ? Math.max(subdivisions, total)
    : subdivisions;
  const low = full
    ? 0
    : (Math.ceil((lo * segmentTotal) / total) * total) / segmentTotal;
  const high = full
    ? total
    : (Math.floor((hi * segmentTotal) / total) * total) / segmentTotal;
  if (
    rebuild ||
    low > drawnLow ||
    high < drawnHigh ||
    (full && (drawnLow !== 0 || drawnHigh !== total))
  ) {
    clear(c);
    trace(c, view, s, total, points, low, high, s.light, toothSteps);
  } else {
    if (low < drawnLow)
      trace(c, view, s, total, points, low, drawnLow, s.light, toothSteps);
    if (high > drawnHigh)
      trace(c, view, s, total, points, drawnHigh, high, s.light, toothSteps);
  }
  drawnLow = low;
  drawnHigh = high;
}
function paint() {
  const c = context(canvas);
  clear(c);
  c.drawImage(buffer, 0, 0);
  if (drawing.hi - drawing.lo < exact.total) {
    trace(
      c,
      view,
      drawing.settings,
      exact.total,
      points,
      drawing.lo,
      drawnLow,
      drawing.settings.light,
    );
    trace(
      c,
      view,
      drawing.settings,
      exact.total,
      points,
      drawnHigh,
      drawing.hi,
      drawing.settings.light,
    );
  }
  gear(c, view, drawing.settings, drawing.k, drawing.settings.light);
  const amount = Math.abs(drawing.k),
    progress = el<HTMLProgressElement>("progress");
  progress.max = exact.total;
  progress.value = amount === 0 ? 0 : amount % exact.total || exact.total;
  el("progress-text").textContent =
    f(drawing.k) + " / " + f(exact.total) + " teeth";
  canvas.dataset.tooth = String(drawing.k);
}
function rebuild() {
  const s = drawing.settings;
  plate(context(grid), view, s, s.light);
  const ac = context(archive);
  clear(ac);
  for (const layer of drawing.layers) {
    const period = counts(layer.plate, layer.gear).total;
    trace(
      ac,
      view,
      layer,
      period,
      sample(layer, period),
      layer.lo,
      layer.hi,
      s.light,
    );
  }
  activeTrace(true);
  paint();
}
function measure() {
  view = viewport(
    canvas.clientWidth,
    canvas.clientHeight,
    window.devicePixelRatio || 1,
  );
  for (const surface of [canvas, grid, archive, buffer]) resize(surface, view);
  rebuild();
}
new ResizeObserver(measure).observe(plot);
window.addEventListener("resize", measure);
function opt(
  value: string | number,
  label: string,
  disabled = false,
  title = "",
) {
  const option = new Option(label, String(value));
  option.disabled = disabled;
  option.title = title;
  return option;
}
function gearOptions() {
  const s = drawing.settings;
  return [...new Set([...gears, s.gear])].sort((a, b) => a - b);
}
function plateOptions() {
  return [...new Set([...plates, drawing.settings.plate])].sort(
    (a, b) => a - b,
  );
}
function renderControls() {
  const s = drawing.settings;
  document.documentElement.dataset.theme = s.light ? "light" : "dark";
  document.documentElement.dataset.base = s.dozenal ? "dozenal" : "decimal";
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", s.light ? "#f0f3f8" : "#080d18");
  select("plate").replaceChildren(
    ...plateOptions().map((n) => opt(n, f(n))),
    opt("custom", "Custom…"),
  );
  select("gear").replaceChildren(
    ...gearOptions().map((n) =>
      opt(
        n,
        f(n),
        n >= s.plate,
        n >= s.plate ? "The gear must be smaller than the plate." : "",
      ),
    ),
  );
  select("plate").value = String(s.plate);
  select("gear").value = String(s.gear);
  el("gear-reason").hidden = !gearOptions().some((g) => g >= s.plate);
  select("speed").replaceChildren(
    ...speeds.map((v) => opt(v, v === "instant" ? "Instant" : v + "×")),
  );
  select("speed").value = s.speed;
  for (const [id, less, more] of [
    ["plate", s.plate <= 24, s.plate >= 300],
    ["gear", s.gear <= 12, s.gear >= s.plate - 1],
    ["speed", s.speed === speeds[0], s.speed === "instant"],
  ] as const) {
    button(id + "-less").disabled = less;
    button(id + "-more").disabled = more;
  }
  const presets = [...new Set([...holes, s.hole])].sort((a, b) => a - b);
  select("hole-preset").replaceChildren(...presets.map((n) => opt(n, n + "%")));
  select("hole-preset").value = String(s.hole);
  const slider = el<HTMLInputElement>("hole");
  slider.value = String(s.hole);
  slider.style.setProperty("--fill", ((s.hole - 10) * 100) / 85 + "%");
  slider.setAttribute("aria-valuetext", s.hole + " percent of gear radius");
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-ink]")) {
    const i = Number(b.dataset.ink);
    b.style.setProperty("--ink", inks[i][s.light ? 2 : 1]);
    b.setAttribute("aria-pressed", String(i === s.ink));
  }
  el("mode").setAttribute("aria-checked", String(s.mode === "drag"));
  canvas.dataset.mode = s.mode;
  for (const mode of ["auto", "drag"])
    el(mode).setAttribute("aria-pressed", String(s.mode === mode));
  for (const [id] of measurements) el(id).textContent = f(exact[id]);
  document
    .querySelector(".readouts")
    ?.classList.toggle("long-values", s.dozenal || exact.total > 9999);
  button("draw").textContent = playing
    ? "Pause"
    : s.mode === "auto" && drawing.k > 0 && drawing.k < exact.total
      ? "Resume"
      : "Draw";
}
function renderProgress() {
  activeTrace();
  paint();
  delayedUrl();
}
function advance(n: number) {
  move(drawing, n);
  renderProgress();
}
function stop() {
  clock.stop();
  playing = false;
}
const clock = animation(advance, () => {
  playing = false;
  renderControls();
  syncUrl();
});
const cancelDrag = dragController(canvas, {
  active: () => drawing.settings.mode === "drag",
  view: () => view,
  plate: () => drawing.settings.plate,
  tooth: () => drawing.k,
  step: (k) => move(drawing, k),
  render: renderProgress,
  begin: () => {
    stop();
    renderControls();
  },
  finish: () => {
    syncUrl();
    renderControls();
  },
});
function apply(patch: Partial<Settings>, reset = false) {
  cancelDrag();
  stop();
  Object.assign(drawing.settings, patch);
  const s = drawing.settings;
  if (s.gear >= s.plate)
    s.gear =
      gearOptions()
        .filter((g) => g < s.plate)
        .at(-1) ?? 12;
  if (reset) resetTrace(drawing);
  exact = counts(s.plate, s.gear);
  points = sample(s, exact.total);
  renderControls();
  rebuild();
  syncUrl();
}
function showDialog(title: string, html: string) {
  el("dialog-title").textContent = title;
  el("dialog-body").innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
button("dismiss").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const b = dialog.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      dialog.close();
  }
};
function customPlate() {
  renderControls();
  showDialog(
    "Custom plate",
    '<form id="custom"><label for="teeth">Plate teeth · 24–300</label><input id="teeth" type="number" inputmode="numeric" required step="1" min="24" max="300"><button class="primary">Use plate</button></form>',
  );
  const input = el<HTMLInputElement>("teeth");
  input.value = String(drawing.settings.plate);
  input.focus();
  input.select();
  el("custom").onsubmit = (e) => {
    e.preventDefault();
    if (!input.reportValidity()) return;
    apply({ plate: input.valueAsNumber }, true);
    dialog.close();
  };
}
for (const id of ["plate", "gear"] as const) {
  select(id).onchange = () => {
    const v = select(id).value;
    if (v === "custom") customPlate();
    else apply({ [id]: Number(v) }, true);
  };
  for (const [suffix, diff] of [
    ["less", -1],
    ["more", 1],
  ] as const)
    button(id + "-" + suffix).onclick = () =>
      apply({ [id]: drawing.settings[id] + diff }, true);
}
function changeSpeed(speed: Speed) {
  const resume = playing;
  apply({ speed });
  if (resume) start();
}
select("speed").onchange = () => changeSpeed(select("speed").value as Speed);
for (const [suffix, diff] of [
  ["less", -1],
  ["more", 1],
] as const)
  button("speed-" + suffix).onclick = () =>
    changeSpeed(speeds[speeds.indexOf(drawing.settings.speed) + diff]);
select("hole-preset").onchange = () =>
  apply({ hole: Number(select("hole-preset").value) }, true);
el("hole").oninput = (e) =>
  apply({ hole: Number((e.target as HTMLInputElement).value) }, true);
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-ink]"))
  b.onclick = () => apply({ ink: Number(b.dataset.ink) });
function setMode(mode: Settings["mode"]) {
  if (mode === drawing.settings.mode) return;
  // A finished cycle begins a fresh hand-drawn pass; a partial cycle continues in either mode.
  apply({ mode }, mode === "drag" && drawing.k === exact.total);
}
button("mode").onclick = () =>
  setMode(drawing.settings.mode === "auto" ? "drag" : "auto");
button("auto").onclick = () => setMode("auto");
button("drag").onclick = () => setMode("drag");
function start() {
  cancelDrag();
  if (drawing.settings.mode === "drag") drawing.settings.mode = "auto";
  if (drawing.k >= exact.total || drawing.k < 0) {
    resetTrace(drawing);
    activeTrace(true);
    paint();
  }
  playing = true;
  renderControls();
  syncUrl();
  clock.play(drawing.k, exact.total, drawing.settings.speed);
}
button("draw").onclick = () => {
  if (playing) {
    stop();
    renderControls();
    syncUrl();
  } else start();
};
button("gear-study").onclick = () => {
  openGearStudy(drawing.settings, showDialog, (gear) => {
    if (gear !== drawing.settings.gear) apply({ gear }, true);
    dialog.close();
  });
};
button("clear").onclick = () => {
  drawing.layers = [];
  apply({}, true);
  notify("Drawing cleared");
};
button("layer").onclick = () => {
  cancelDrag();
  stop();
  newLayer(drawing);
  apply({});
  notify("New ink layer");
};
button("settings").onclick = () => {
  showDialog(
    "Settings",
    '<label class="setting">Light theme<input id="light" type="checkbox"></label><label class="setting">Dozenal readouts<input id="dozenal" type="checkbox"></label><label class="setting">Keep ink when reversing<input id="keep" type="checkbox"></label>',
  );
  for (const key of ["light", "dozenal", "keep"] as const) {
    const check = el<HTMLInputElement>(key);
    check.checked = drawing.settings[key];
    check.onchange = () => apply({ [key]: check.checked });
  }
  const exportButton = document.createElement("button");
  exportButton.className = "primary";
  exportButton.textContent = "Export drawing";
  el("dialog-body").append(exportButton);
  exportButton.onclick = () => {
    showDialog(
      "Export drawing",
      `<p>Download the ink from every layer on a transparent square. The gears and grid stay on the instrument.</p>
       <button class="primary" id="export-svg">Download SVG</button>
       <button class="primary" id="export-png">Download PNG · ${exportSize} × ${exportSize}</button>
       <p class="hint" id="export-status" role="status"></p>`,
    );
    button("export-svg").focus();
    for (const format of ["svg", "png"] as const) {
      const action = button("export-" + format);
      action.onclick = async () => {
        const status = el("export-status");
        action.disabled = true;
        try {
          await downloadDrawing(drawing, format);
          status.textContent = format.toUpperCase() + " download started.";
        } catch {
          status.textContent = "The download could not be created. Try again.";
        } finally {
          action.disabled = false;
        }
      };
    }
  };
};
button("open-clock").onclick = () => {
  cancelDrag();
  stop();
  renderControls();
  syncUrl();
  showDialog("Tooth clock", clockBody);
  inspectClock(el("dialog-body"), drawing.settings, drawing.k, (tooth) => {
    advance(tooth);
    renderControls();
    syncUrl();
    dialog.close();
  });
};
for (const [id, label, desc] of measurements)
  button("metric-" + id).onclick = () => {
    const s = drawing.settings;
    const detail = {
      lobes: f(s.plate) + " ÷ " + f(exact.factor) + " = " + f(exact.lobes),
      trips: f(s.gear) + " ÷ " + f(exact.factor) + " = " + f(exact.trips),
      total: f(s.plate) + " × " + f(exact.trips) + " = " + f(exact.total),
      factor: "gcd(" + f(s.plate) + ", " + f(s.gear) + ") = " + f(exact.factor),
    }[id];
    showDialog(
      label,
      "<p>" + desc + '</p><p class="formula">' + detail + "</p>" +
        (id === "factor" ? factorView(s) : ""),
    );
  };
button("share").onclick = async () => {
  syncUrl();
  const url = location.href;
  try {
    await navigator.clipboard.writeText(url);
    notify("Drawing link copied");
  } catch {
    showDialog(
      "Share drawing",
      '<label for="share-url">Copy this link to reopen the drawing, including its layers.</label><input id="share-url" type="text" readonly>',
    );
    const field = el<HTMLInputElement>("share-url");
    field.value = url;
    field.focus();
    field.select();
  }
};
window.addEventListener("hashchange", () => {
  if (dialog.open) dialog.close();
  cancelDrag();
  stop();
  drawing = decode(location.hash);
  apply({});
});
const primeLink = el<HTMLAnchorElement>("prime-link");
primeLink.hash = encode(drawing);
for (const event of ["click", "pointerdown", "contextmenu", "focus"]) {
  primeLink.addEventListener(event, syncUrl);
}
window.addEventListener("pagehide", syncUrl);
renderControls();
measure();
