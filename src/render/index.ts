import { pose, TAU } from "../geometry";
import { holes, inks, type Setup } from "../model";

export interface View {
  width: number;
  height: number;
  x: number;
  y: number;
  radius: number;
  dpr: number;
}
export function viewport(width: number, height: number, dpr: number): View {
  const padding = Math.min(39, Math.max(34, Math.min(width, height) * 0.065));
  return {
    width,
    height,
    x: width / 2,
    y: height / 2,
    radius: Math.max(1, Math.min(width, height) / 2 - padding),
    dpr,
  };
}
export function resize(canvas: HTMLCanvasElement, v: View) {
  canvas.width = Math.max(1, Math.round(v.width * v.dpr));
  canvas.height = Math.max(1, Math.round(v.height * v.dpr));
}
export function clear(context: CanvasRenderingContext2D) {
  context.resetTransform();
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
}
export const plotRotationDegrees = -45;
function plottingSpace(c: CanvasRenderingContext2D, v: View) {
  c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  c.translate(v.x, v.y);
  c.scale(v.radius, v.radius);
  c.rotate((plotRotationDegrees * Math.PI) / 180);
}
function teeth(
  c: CanvasRenderingContext2D,
  teeth: number,
  radius: number,
  depth: number,
  phase = 0,
) {
  c.beginPath();
  for (let i = 0; i < teeth; i++) {
    for (const [shift, offset] of [
      [-0.5, -1],
      [-0.29, -1],
      [-0.17, 1],
      [0.17, 1],
      [0.29, -1],
    ]) {
      const angle = ((i + shift) * TAU) / teeth + phase;
      const length = radius + offset * depth;
      const x = length * Math.cos(angle),
        y = length * Math.sin(angle);
      if (i === 0 && shift === -0.5) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
  }
  c.closePath();
}
export function plate(
  c: CanvasRenderingContext2D,
  v: View,
  s: Setup,
  light: boolean,
) {
  clear(c);
  c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  c.strokeStyle = light ? "#dce2ee" : "#202b40";
  c.lineWidth = 0.7;
  c.beginPath();
  const grid = Math.max(22, Math.min(v.width, v.height) / 25);
  for (let x = v.x % grid; x < v.width; x += grid) {
    c.moveTo(x, 0);
    c.lineTo(x, v.height);
  }
  for (let y = v.y % grid; y < v.height; y += grid) {
    c.moveTo(0, y);
    c.lineTo(v.width, y);
  }
  c.stroke();
  plottingSpace(c, v);
  const depth = Math.min(0.027, 0.92 / s.plate);
  // At high counts use every other tick. An odd plate still has its true final tooth.
  teeth(c, s.plate, 1, depth);
  c.moveTo(1 + depth + 2.5 / v.radius, 0);
  c.arc(0, 0, 1 + depth + 2.5 / v.radius, 0, TAU, true);
  c.fillStyle = light ? "#72839d" : "#92a5be";
  c.fill("evenodd");
  c.beginPath();
  for (let i = 0; i < s.plate; i += s.plate > 150 ? 2 : 1) {
    const a = (TAU * i) / s.plate,
      inner = 1 + depth + 4.5 / v.radius,
      outer = inner + (i % 4 === 0 ? 4 : 2) / v.radius;
    c.moveTo(inner * Math.cos(a), inner * Math.sin(a));
    c.lineTo(outer * Math.cos(a), outer * Math.sin(a));
  }
  c.lineWidth = 0.9 / v.radius;
  c.strokeStyle = light ? "#8494aa" : "#52637d";
  c.stroke();
}
type StrokeTarget = Pick<CanvasRenderingContext2D, "beginPath" | "moveTo" | "lineTo" | "stroke">;
function section(
  c: StrokeTarget,
  s: Setup,
  period: number,
  data: Float64Array,
  from: number,
  to: number,
  toothSteps: boolean,
) {
  if (from >= to) return;
  const n = data.length / 2 - 1,
    start = pose(s, from),
    end = pose(s, to);
  c.beginPath();
  c.moveTo(start.x, start.y);
  if (toothSteps && n < period) {
    // A large coprime pair can have fewer cached vertices than teeth. Draw its
    // live stroke through each crossed tooth without enlarging the sample cache.
    for (let tooth = Math.floor(from) + 1; tooth < to; tooth++) {
      const p = pose(s, tooth);
      c.lineTo(p.x, p.y);
    }
  } else {
    const last = Math.ceil((to * n) / period);
    for (let j = Math.floor((from * n) / period) + 1; j < last; j++)
      c.lineTo(data[2 * j], data[2 * j + 1]);
  }
  c.lineTo(end.x, end.y);
  c.stroke();
}
export function traceWidth(radius: number) {
  return Math.max(1.7, Math.min(2.8, radius * 0.0064)) / radius;
}
export function trace(
  c: CanvasRenderingContext2D,
  v: View,
  s: Setup,
  period: number,
  data: Float64Array,
  lo: number,
  hi: number,
  light: boolean,
  toothSteps = false,
) {
  if (hi <= lo) return;
  plottingSpace(c, v);
  c.lineWidth = traceWidth(v.radius);
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = inks[s.ink][light ? 2 : 1];
  strokeTrace(c, s, period, data, lo, hi, toothSteps);
}
export function strokeTrace(
  c: StrokeTarget,
  s: Setup,
  period: number,
  data: Float64Array,
  lo: number,
  hi: number,
  toothSteps = false,
) {
  if (hi <= lo) return;
  if (hi - lo >= period) {
    section(c, s, period, data, 0, period, false);
    return;
  }
  const start = ((lo % period) + period) % period,
    end = start + hi - lo;
  section(c, s, period, data, start, Math.min(end, period), toothSteps);
  if (end > period) section(c, s, period, data, 0, end - period, toothSteps);
}
export function gear(
  c: CanvasRenderingContext2D,
  v: View,
  s: Setup,
  k: number,
  light: boolean,
) {
  plottingSpace(c, v);
  const p = pose(s, k),
    radius = s.gear / s.plate,
    depth = Math.min(0.027, 0.92 / s.plate);
  c.translate(p.cx, p.cy);
  c.rotate(p.turn);
  teeth(c, s.gear, radius, depth);
  c.fillStyle = light ? "rgba(116,143,190,.23)" : "rgba(133,158,193,.28)";
  c.strokeStyle = light ? "#617998" : "#93a7c2";
  c.lineWidth = 1.6 / v.radius;
  c.fill();
  c.stroke();
  const dot = Math.min(radius * 0.037, 4.7 / v.radius);
  function disc(x: number, y: number, r: number, fill: string) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = fill;
    c.fill();
  }
  disc(0, 0, dot * 1.55, light ? "#728aa9" : "#8098b9");
  for (const h of holes) {
    if (h === s.hole) continue;
    disc((radius * h) / 100, 0, dot * 0.56, light ? "#93a4be" : "#7c91ac");
  }
  disc((radius * s.hole) / 100, 0, dot * 1.65, inks[s.ink][light ? 2 : 1]);
}
