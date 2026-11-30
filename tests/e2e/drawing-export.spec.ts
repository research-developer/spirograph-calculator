import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function download(page: Page, kind: "SVG" | "PNG") {
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download " + kind }).click();
  const file = await event;
  expect(file.suggestedFilename()).toBe("spirograph." + kind.toLowerCase());
  return readFile((await file.path())!);
}

test("downloads matching transparent SVG and PNG of archived and partial ink", async ({ page }) => {
  const hash = "#plate105-gear30-ink4-drag-light-at10-lon2-layer96x36x70x0x0x288";
  await page.goto("/" + hash);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Export drawing" }).click();
  const svg = await download(page, "SVG");
  const png = await download(page, "PNG");
  const check = await page.evaluate(async ({ svgText, pngBase64 }) => {
    const xml = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const paths = [...xml.querySelectorAll("path")];
    const bitmap = async (url: string) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
    };
    const vector = await bitmap("data:image/svg+xml," + encodeURIComponent(svgText));
    const raster = await bitmap("data:image/png;base64," + pngBase64);
    let mint = 0, coral = 0, ink = 0, mismatched = 0;
    for (let i = 0; i < raster.data.length; i += 4) {
      const opaque = raster.data[i + 3] >= 128, vectorOpaque = vector.data[i + 3] >= 128;
      if (opaque || vectorOpaque) ink++;
      if (opaque !== vectorOpaque) mismatched++;
      if (raster.data[i + 3] === 255) {
        const rgb = Array.from(raster.data.slice(i, i + 3)).join(",");
        if (rgb === "23,108,72") mint++;
        if (rgb === "183,60,55") coral++;
      }
    }
    return {
      size: [vector.width, vector.height, raster.width, raster.height],
      strokes: paths.map(p => p.getAttribute("stroke")),
      lengths: paths.map(p => p.getTotalLength()),
      corner: raster.data[3], ink, mint, coral, mismatch: mismatched / ink,
    };
  }, { svgText: svg.toString(), pngBase64: png.toString("base64") });
  expect(check.size).toEqual([1024, 1024, 1024, 1024]);
  // The archived full trace precedes the two pieces of active ink crossing tooth 0.
  expect(check.strokes).toEqual(["#176c48", "#b73c37", "#b73c37"]);
  expect(check.lengths[0]).toBeGreaterThan(check.lengths[1] + check.lengths[2]);
  expect(check.corner).toBe(0);
  expect(check.ink).toBeGreaterThan(1000);
  expect(check.mint).toBeGreaterThan(1000);
  expect(check.coral).toBeGreaterThan(10);
  expect(check.mismatch).toBeLessThan(0.02);
  await expect(page).toHaveURL("/" + hash);
});
