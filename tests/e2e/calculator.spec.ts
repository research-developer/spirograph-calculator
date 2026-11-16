import { test, expect, type Page } from "@playwright/test";

async function frames(page: Page, n = 1) {
  await page.evaluate(
    (count) =>
      new Promise<void>((resolve) => {
        function step() {
          if (--count <= 0) resolve();
          else requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }),
    n,
  );
}
test("auto plays, pauses, resumes, clears and stops exactly at closure", async ({
  page,
}) => {
  await page.goto("/");
  const c = page.locator("#mechanism");
  await expect(c).toHaveAttribute("data-tooth", "288");
  await page.locator("#draw").click();
  await expect(page.locator("#draw")).toHaveText("Pause");
  await frames(page, 8);
  await page.locator("#draw").click();
  const paused = Number(await c.getAttribute("data-tooth"));
  expect(paused).toBeGreaterThan(0);
  await frames(page, 5);
  expect(Number(await c.getAttribute("data-tooth"))).toBe(paused);
  await page.locator("#speed").selectOption("8");
  await page.locator("#draw").click();
  await expect(c).toHaveAttribute("data-tooth", "288");
  await expect(page.locator("#draw")).toHaveText("Draw");
  await page.locator("#clear").click();
  await expect(c).toHaveAttribute("data-tooth", "0");
});
test("three jittery turns, reverse, center pass, pointer capture outside, and hit tolerance", async ({
  page,
}) => {
  await page.goto("/#drag");
  const c = page.locator("#mechanism"),
    b = (await c.boundingBox())!;
  const cx = b.x + b.width / 2,
    cy = b.y + b.height / 2,
    short = Math.min(b.width, b.height);
  const radius = short / 2 - Math.min(39, Math.max(34, short * 0.065));
  await page.mouse.move(cx + radius + 40, cy);
  await page.mouse.down();
  expect(await c.getAttribute("data-dragging")).not.toBe("true");
  await page.mouse.up();
  await page.mouse.move(cx + radius + 30, cy);
  await page.mouse.down();
  await expect(c).toHaveAttribute("data-dragging", "true");
  await c.evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    let prev = Number(canvas.dataset.tooth),
      max = 0;
    function frame() {
      const k = Number(canvas.dataset.tooth);
      max = Math.max(max, Math.abs(k - prev));
      prev = k;
      canvas.dataset.observedStep = String(max);
      if (canvas.dataset.dragging === "true") requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  let seed = 41;
  async function turn(dir: number) {
    for (let i = 1; i <= 96; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const r = radius * 0.74 + ((seed / 2 ** 32) * 60 - 30),
        angle = (dir * i * Math.PI * 2) / 96;
      await page.mouse.move(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
    }
  }
  for (let j = 0; j < 3; j++) await turn(1);
  await expect(c).toHaveAttribute("data-tooth", "288");
  await turn(-1);
  await expect(c).toHaveAttribute("data-tooth", "192");
  await page.mouse.move(cx + 5, cy + 2);
  await frames(page, 4);
  await expect(c).toHaveAttribute("data-tooth", "192");
  await page.mouse.move(cx - 20, cy);
  await frames(page, 2);
  await expect(c).toHaveAttribute("data-tooth", "192");
  await page.mouse.move(b.x - 8, cy);
  await frames(page, 20);
  await expect(c).toHaveAttribute("data-dragging", "true");
  await page.mouse.move(cx, cy - radius * 0.8);
  await frames(page, 8);
  await page.mouse.up();
  await expect(c).toHaveAttribute("data-dragging", "false");
  await expect(c).toHaveAttribute("data-observed-step", "1");
});
test("arrows, retracing, retained ink, layers and share restoration survive a resize", async ({
  page,
}) => {
  await page.goto("/#drag");
  const c = page.locator("#mechanism");
  await c.press("ArrowRight");
  await c.press("ArrowRight");
  await c.press("ArrowLeft");
  await expect(c).toHaveAttribute("data-tooth", "1");
  expect(page.url()).not.toContain("hi2");
  await page.locator("#settings").click();
  await page.getByLabel("Keep ink when reversing").check();
  await page.locator("#dismiss").click();
  await c.press("ArrowRight");
  await c.press("ArrowLeft");
  expect(page.url()).toContain("hi2");
  await page.locator("#layer").click();
  await page.locator("#gear").selectOption("30");
  await c.press("ArrowLeft");
  const shared = page.url();
  expect(shared).toContain("layer96x36x70x0x0x2");
  await page.reload();
  await expect(c).toHaveAttribute("data-tooth", "-1");
  await expect(page.locator("#gear")).toHaveValue("30");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("#draw")).toBeVisible();
  expect(page.url()).toBe(shared);
  expect(
    await page.locator("#archive").evaluate((n) => {
      const c = n as HTMLCanvasElement,
        ctx = c.getContext("2d")!,
        pixels = ctx.getImageData(0, 0, c.width, c.height).data;
      return pixels.some((v, i) => i % 4 === 3 && v > 0);
    }),
  ).toBe(true);
  await page.locator("#clear").click();
  expect(page.url()).not.toContain("layer");
});
test("custom plates, disabled gears, accessible metric help, and dozenal mobile layout", async ({
  page,
}) => {
  await page.goto("/#base12");
  await expect(page.locator("#total")).toHaveText("200 [288]");
  await page.locator("#metric-factor").click();
  await expect(page.locator("#dialog")).toContainText("largest whole number");
  await page.keyboard.press("Escape");
  await page.locator("#plate").selectOption("custom");
  await page.locator("#teeth").fill("25");
  await page.locator("#custom button").click();
  expect(await page.locator('#gear option[value="36"]').isDisabled()).toBe(
    true,
  );
  await page.locator("#hole-preset").selectOption("90");
  await expect(page.locator("#hole")).toHaveValue("90");
  await page.goto("/#plate299-gear298-base12");
  await page.setViewportSize({ width: 375, height: 812 });
  await frames(page, 3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
for (const [R, r] of [
  [96, 24],
  [96, 36],
  [105, 30],
  [105, 63],
  [120, 48],
  [144, 84],
]) {
  test("instant reference " + R + "/" + r, async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 680 });
    await page.goto("/#plate" + R + "-gear" + r + "-speedinstant-at0");
    await page.locator("#draw").click();
    await expect(page.locator("#plot")).toHaveScreenshot(
      "plate-" + R + "-gear-" + r + ".png",
    );
  });
}
test("phone layout, colors and shareable settings persist without overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Coral ink" }).click();
  await page.locator("#settings").click();
  await page.getByLabel("Light theme").check();
  await page.locator("#dismiss").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Coral ink" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});
