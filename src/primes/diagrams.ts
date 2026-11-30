import { pose, segmentCount, TAU } from "../geometry";
import type { PrimeGear, Reading } from "./readings";
import { orbitTooth } from "./readings";

function surface(canvas: HTMLCanvasElement) {
  const size = canvas.getBoundingClientRect().width;
  const pixels = Math.max(1, Math.round(size * devicePixelRatio));
  canvas.width = canvas.height = pixels;
  const ctx = canvas.getContext("2d")!;
  // Drawing coordinates span a 320-square viewport regardless of pixel density.
  const scale = pixels / 320;
  ctx.setTransform(scale, 0, 0, scale, 160 * scale, 160 * scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const styles = getComputedStyle(canvas);
  const color = (name: string) => styles.getPropertyValue("--" + name).trim();
  return {
    ctx, muted: color("muted"), soft: color("soft"), line: color("line"),
    ink: color("prime-ink"), brass: color("prime-brass"), copper: color("prime-copper"),
    text: color("text"), plot: color("plot"),
  };
}
function radial(tooth: number, teeth: number, radius: number) {
  const angle = TAU * tooth / teeth;
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}
type Point = ReturnType<typeof radial>;
function stroke(ctx: CanvasRenderingContext2D, points: Point[], color: string, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function circle(ctx: CanvasRenderingContext2D, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
}
function dot(ctx: CanvasRenderingContext2D, pt: Point, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, radius, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawDirection(
  canvas: HTMLCanvasElement, gear: PrimeGear, value: Reading | null,
  showMirrors: boolean, showSubgroups: boolean, showClass: boolean,
) {
  const { ctx, ink, muted, line, soft, brass, copper, text, plot } = surface(canvas);
  const teeth = gear.teeth, m = teeth / 6;
  circle(ctx, 113, line);
  circle(ctx, 102, soft);
  if (showSubgroups) {
    // M consists of the six mirror directions. U is the triangle inside M.
    for (const [spacing, color] of [[m, copper], [2 * m, brass]] as const) {
      const points: Point[] = [];
      for (let j = 0; j <= teeth; j += spacing) points.push(radial(j, teeth, 95));
      stroke(ctx, points, color);
    }
  }
  ctx.font = "11px Plex, monospace";
  for (let j = 0; j < teeth; j++) {
    const i = gear.mirrors.indexOf(j);
    const mirror = showMirrors && i >= 0;
    const color = mirror ? (i < 3 ? brass : copper) : line;
    stroke(ctx, [radial(j, teeth, 106), radial(j, teeth, mirror ? 121 : 117)], color, mirror ? 4 : 1.5);
    const label = radial(j, teeth, 135);
    ctx.fillStyle = mirror ? color : muted;
    ctx.fillText(String(j), label.x, label.y);
  }
  if (value) {
    if (showClass) {
      const innerTeeth = teeth / 3;
      const group = [0, 1, 2, 3].map(n => radial(value.k + n * innerTeeth, teeth, 88));
      ctx.setLineDash([4, 4]);
      stroke(ctx, group, ink, 1.5);
      ctx.setLineDash([]);
      for (const pt of group.slice(0, 3)) dot(ctx, pt, 3, ink);
    }
    if (value.k > 0) {
      const end = TAU * value.j / teeth - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(0, 0, 101, end - TAU * value.k / teeth, end);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const tick = radial(value.j, teeth, 106);
    stroke(ctx, [{ x: 0, y: 0 }, tick], ink, 2);
    dot(ctx, tick, 5, ink);
  }
  dot(ctx, { x: 0, y: 0 }, 34, plot);
  ctx.fillStyle = muted;
  ctx.font = "12px Plex, monospace";
  ctx.fillText("gear q", 0, -10);
  ctx.font = "600 26px Geist, sans-serif";
  ctx.fillStyle = text;
  ctx.fillText(String(gear.q), 0, 12);
}

export function drawFigure(canvas: HTMLCanvasElement, gear: PrimeGear, value: Reading | null, step: number) {
  const { ctx, ink, muted, line, soft, text, plot } = surface(canvas);
  const ring = gear.teeth / 3;
  circle(ctx, 113, line);
  for (let j = 0; j < ring; j++) {
    stroke(ctx, [radial(j, ring, 108), radial(j, ring, 119)], line, 2);
    const label = radial(j, ring, 134);
    ctx.fillStyle = muted;
    ctx.font = "12px Plex, monospace";
    ctx.fillText(String(j), label.x, label.y);
  }
  if (!value) {
    ctx.fillStyle = muted;
    ctx.font = "15px Geist, sans-serif";
    ctx.fillText("No orbit", 0, 0);
    return;
  }
  const tooth = orbitTooth(step, value.k, ring);
  if (value.k === 0) {
    dot(ctx, radial(0, ring, 113), 6, ink);
    return;
  }
  const setup = { plate: ring, gear: value.k, hole: 70, ink: 0 };
  const point = (rolled: number) => {
    const { x, y } = pose(setup, rolled);
    return { x: 113 * y, y: -113 * x };
  };
  const count = segmentCount(setup, value.total);
  const curve = Array.from({ length: count + 1 }, (_, i) => point(value.total * i / count));
  stroke(ctx, curve, ink, 1.7);
  const start = step * value.k;
  const segments = Math.ceil(count / value.lobes);
  const nextArc = Array.from({ length: segments + 1 }, (_, i) => point(start + value.k * i / segments));
  stroke(ctx, nextArc, text, 2.6);
  stroke(ctx, [point(start), radial(tooth, ring, 114)], soft, 1.2);
  dot(ctx, radial(tooth, ring, 114), 4, ink);
  dot(ctx, point(start), 6, plot);
  dot(ctx, point(start), 4, ink);
  // An arrowhead tangent to the highlighted arc distinguishes the two windings.
  const middle = Math.floor(segments / 2);
  const a = nextArc[middle - 1], b = nextArc[middle];
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const wing = (offset: number) => ({
    x: b.x - 6 * Math.cos(angle + offset), y: b.y - 6 * Math.sin(angle + offset),
  });
  stroke(ctx, [wing(0.6), b, wing(-0.6)], text, 2);
}
