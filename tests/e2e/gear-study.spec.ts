import { expect, test } from "@playwright/test";

test("sweep holds the plate, draws every thumbnail and applies only a selected gear", async ({
  page,
}) => {
  await page.goto("/#plate24-gear12-drag-at3");
  const source = page.url();
  await page.getByRole("button", { name: "Gear study" }).click();
  await expect(
    page.getByRole("button", { name: "Show smaller gears" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Gear 12 2 lobes 1 trip" }),
  ).toBeVisible();
  const painted = await page
    .locator(".study-card canvas")
    .evaluateAll((canvases) =>
      canvases.map((node) => {
        const canvas = node as HTMLCanvasElement;
        return canvas
          .getContext("2d")!
          .getImageData(0, 0, canvas.width, canvas.height)
          .data.some((value, i) => i % 4 === 3 && value > 0);
      }),
    );
  expect(painted).toEqual([true, true, true]);
  const next = page.getByRole("button", { name: "Show larger gears" });
  for (let i = 0; i < 3; i++) await next.click();
  await expect(next).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Gear 23 24 lobes 23 trips" }),
  ).toBeVisible();
  expect(page.url()).toBe(source);
  await page.getByRole("button", { name: "Gear 22 12 lobes 11 trips" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator("#gear")).toHaveValue("22");
  await expect(page.locator("#plate")).toHaveValue("24");
  await expect(page.locator("#mechanism")).toHaveAttribute("data-tooth", "0");
});

test("practice withholds the result and checks equivalent gear pairs in dozenal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto("/#light-base12");
  const source = page.url();
  await page.getByRole("button", { name: "Gear study" }).click();
  await page.getByRole("button", { name: "Practice" }).click();
  await page.getByLabel("Lesson").selectOption("1");
  await expect(page.locator("#study-drawn")).toHaveCount(0);
  await expect(page.locator("#study-result")).toBeEmpty();
  await page.locator("#study-lobes").fill("7");
  await page.locator("#study-trips").fill("2");
  await page.getByRole("button", { name: "Draw and check" }).click();
  await expect(page.locator("#study-result")).toContainText(
    "Correct prediction",
  );
  await expect(page.locator("#study-result")).toContainText(
    "shared factor is 13 [15]",
  );
  await expect(page.locator("#study-drawn")).toBeVisible();
  await page.locator("#study-lobes").fill("8");
  await expect(page.locator("#study-result")).toBeEmpty();
  await page.getByRole("button", { name: "Draw and check" }).click();
  await expect(page.locator("#study-result")).toContainText(
    "Compare the result",
  );
  await page.getByLabel("Lesson").selectOption("3");
  await page.getByLabel("Plate teeth").fill("A0");
  await page.getByLabel("Gear teeth").fill("B");
  await page.getByRole("button", { name: "Check this pair" }).click();
  await expect(page.locator("#study-result")).toContainText("Use a plate");
  await page.getByLabel("Gear teeth").fill("18");
  await page.getByRole("button", { name: "Check this pair" }).click();
  await expect(page.locator("#study-result")).toContainText("Matching pair");
  expect(
    await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  ).toBe(true);
  expect(page.url()).toBe(source);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Gear study" })).toBeFocused();
});
