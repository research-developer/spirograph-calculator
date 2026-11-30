import { test, expect } from "vitest";
import { drawingSvg } from "../src/export";
import { decode } from "../src/state";
import { pose } from "../src/geometry";

test("a partial export includes the exact endpoints at both sides of the wrap", () => {
  const drawing = decode("#drag-at2-lon3");
  const svg = drawingSvg(drawing);
  const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map(match => match[1]);
  expect(paths).toHaveLength(2);
  const command = (op: string, tooth: number) => {
    const { x, y } = pose(drawing.settings, tooth);
    return op + x.toFixed(7) + " " + y.toFixed(7);
  };
  expect(paths[0].startsWith(command("M", 285))).toBe(true);
  expect(paths[0].endsWith(command("L", 288))).toBe(true);
  expect(paths[1].startsWith(command("M", 0))).toBe(true);
  expect(paths[1].endsWith(command("L", 2))).toBe(true);
  expect(svg).toContain('stroke="#a1f6c3"');
});

test("a cleared drawing exports blank and extra revolutions export one full trace", () => {
  expect(drawingSvg(decode("#drag"))).not.toContain("<path");
  expect(drawingSvg(decode("#at9999"))).toBe(drawingSvg(decode("")));
});

test("a partial large-gear drag exports each crossed tooth", () => {
  const svg = drawingSvg(decode("#plate300-gear299-drag-at75"));
  const path = svg.match(/ d="([^"]+)"/)![1];
  expect(path.match(/L/g)).toHaveLength(75);
});
