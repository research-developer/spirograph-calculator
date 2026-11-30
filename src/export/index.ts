import { sample } from "../geometry";
import { counts } from "../math";
import { inks, type Drawing, type Trace } from "../model";
import { plotRotationDegrees, strokeTrace, trace, traceWidth, viewport } from "../render";

export const exportSize = 1024;
const view = viewport(exportSize, exportSize, 1);

function renderLayers(
  drawing: Drawing,
  render: (layer: Trace, period: number, points: Float64Array, toothSteps: boolean) => void,
) {
  const active = { ...drawing.settings, lo: drawing.lo, hi: drawing.hi };
  for (const layer of [...drawing.layers, active]) {
    if (layer.hi <= layer.lo) continue;
    const period = counts(layer.plate, layer.gear).total;
    render(layer, period, sample(layer, period), layer === active && drawing.settings.mode === "drag");
  }
}

export function drawingSvg(drawing: Drawing) {
  const paths: string[] = [];
  renderLayers(drawing, (layer, period, points, toothSteps) => {
    const commands: string[] = [];
    const command = (op: string, x: number, y: number) =>
      commands.push(op + x.toFixed(7) + " " + y.toFixed(7));
    strokeTrace({
      beginPath() { commands.length = 0; },
      moveTo(x, y) { command("M", x, y); },
      lineTo(x, y) { command("L", x, y); },
      stroke() {
        const color = inks[layer.ink][drawing.settings.light ? 2 : 1];
        paths.push(`<path stroke="${color}" d="${commands.join(" ")}"/>`);
      },
    }, layer, period, points, layer.lo, layer.hi, toothSteps);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${exportSize}" height="${exportSize}" viewBox="0 0 ${exportSize} ${exportSize}">
<title>Spirograph drawing</title>
<g transform="translate(${view.x} ${view.y}) scale(${view.radius}) rotate(${plotRotationDegrees})" fill="none" stroke-width="${traceWidth(view.radius)}" stroke-linecap="round" stroke-linejoin="round">
${paths.join("\n")}
</g></svg>`;
}

function drawingPng(drawing: Drawing): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = exportSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  renderLayers(drawing, (layer, period, points, toothSteps) =>
    trace(ctx, view, layer, period, points, layer.lo, layer.hi, drawing.settings.light, toothSteps),
  );
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG encoding failed")), "image/png");
  });
}

export async function downloadDrawing(drawing: Drawing, format: "svg" | "png") {
  const blob = format === "svg"
    ? new Blob([drawingSvg(drawing)], { type: "image/svg+xml" })
    : await drawingPng(drawing);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "spirograph." + format;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to consume the object URL after the synthetic click.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
