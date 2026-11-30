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
  let seed = 41;
  async function turn(dir: number) {
    for (let i = 1; i <= 12; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const r = radius * 0.74 + ((seed / 2 ** 32) * 60 - 30),
        angle = (dir * i * Math.PI * 2) / 12;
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
  await expect(c).toHaveAttribute("data-tooth", "216");
});
test("a fast release flushes the last motion, retains the reversal and plots every tooth", async ({
  page,
}) => {
  await page.goto("/#plate300-gear299-drag-keep");
  const canvas = page.locator("#mechanism");
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  // Use real pointer capture, then deliver a burst before the browser can paint.
  await canvas.evaluate((c) => {
    c.addEventListener(
      "pointerdown",
      (e) => {
        (c as HTMLElement).dataset.testPointer = String(
          (e as PointerEvent).pointerId,
        );
      },
      { once: true },
    );
  });
  await page.mouse.move(cx + 100, cy);
  await page.mouse.down();
  const result = await canvas.evaluate(
    (c, { cx, cy, id }) => {
      const vertices: number[][] = [];
      let paints = 0;
      const proto = CanvasRenderingContext2D.prototype;
      const { lineTo, drawImage } = proto;
      proto.lineTo = function (x, y) {
        if (!this.canvas.isConnected) vertices.push([x, y]);
        lineTo.call(this, x, y);
      };
      proto.drawImage = function (...args: Parameters<typeof drawImage>) {
        if (this.canvas === c) paints++;
        drawImage.apply(this, args);
      };
      function send(type: string, x: number, y: number) {
        c.dispatchEvent(
          new PointerEvent(type, {
            pointerId: id,
            clientX: cx + x,
            clientY: cy + y,
          }),
        );
      }
      try {
        send("pointermove", 0, 100); // Roll 75 teeth before entering the center.
        send("pointermove", 3, -4);
        send("pointermove", 0, -100); // Re-anchor on the opposite side.
        send("pointerup", -100, 0); // Reverse 75 teeth on release.
      } finally {
        proto.lineTo = lineTo;
        proto.drawImage = drawImage;
      }
      return { vertices, paints, tooth: (c as HTMLElement).dataset.tooth };
    },
    { cx, cy, id: Number(await canvas.getAttribute("data-test-pointer")) },
  );
  await page.mouse.up();
  expect(result.paints).toBe(1);
  expect(result.tooth).toBe("0");
  expect(page.url()).toContain("hi75");
  // This coprime pair's 89,700-tooth cycle exceeds the 20,000-point cache.
  // Observe the offscreen ink path itself, independently of the progress label.
  expect(result.vertices).toHaveLength(75);
  for (const [i, [x, y]] of result.vertices.entries()) {
    const angle = (2 * Math.PI * (i + 1)) / 300;
    const expectedX =
      Math.cos(angle) / 300 + (299 / 300) * 0.7 * Math.cos(angle / 299);
    const expectedY =
      Math.sin(angle) / 300 - (299 / 300) * 0.7 * Math.sin(angle / 299);
    expect(Math.hypot(x - expectedX, y - expectedY)).toBeLessThan(1e-12);
  }
});

test("touch input tracks the finger by the next paint and survives a center pass", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  try {
    await page.goto("/#drag");
    const canvas = page.locator("#mechanism");
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const cx = box.x + box.width / 2,
      cy = box.y + box.height / 2;
    const input = await page.context().newCDPSession(page);
    function touch(type: "touchStart" | "touchMove", dx: number, dy: number) {
      return input.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [{ x: cx + dx, y: cy + dy }],
      });
    }
    await touch("touchStart", 85, 0);
    await touch("touchMove", 0, 85);
    await frames(page);
    expect(await canvas.getAttribute("data-tooth")).toBe("24");
    await touch("touchMove", 2, 4);
    await touch("touchMove", 60, -60);
    await frames(page);
    expect(await canvas.getAttribute("data-tooth")).toBe("24");
    await input.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await expect(canvas).toHaveAttribute("data-dragging", "false");
    expect(page.url()).toContain("at24");
  } finally {
    await page.close();
  }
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
