import { test, expect } from "@playwright/test";

test("follow a prime orbit and return to the captured drawing", async ({ page }) => {
  await page.goto("/#plate105-gear30-drag-at7");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("link", { name: "Prime explorer" }).click();
  await expect(page.getByRole("heading", { name: "Prime explorer" })).toBeVisible();
  await expect(page.locator("#prime-lobes")).toHaveText("3");
  await expect(page.locator("#prime-trips")).toHaveText("2");
  await expect(page.locator("#prime-total")).toHaveText("12");
  await page.getByRole("button", { name: "Next tip" }).click();
  await expect(page.locator("#cursor")).toHaveText("Step 1 of 3 · tooth 4 → 2");
  await page.reload();
  await expect(page.locator("#cursor")).toContainText("tooth 4 → 2");
  const ring = page.locator("#outer");
  const pixels = () => ring.evaluate(c => (c as HTMLCanvasElement).toDataURL());
  const original = await pixels();
  await page.getByLabel("Mirror teeth").uncheck();
  expect(await pixels()).not.toBe(original);
  const mirrorsOff = await pixels();
  await page.getByLabel("Subgroup outlines").uncheck();
  expect(await pixels()).not.toBe(mirrorsOff);
  await page.getByRole("link", { name: "Calculator" }).click();
  await expect(page).toHaveURL(/\/#plate105-gear30-drag-at7$/);
});

test("undefined and stationary orbits at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/primes/?p=13&q=13");
  await expect(page.locator("#prime-lobes")).toHaveText("—");
  await expect(page.locator("#outer-desc")).toContainText("no direction");
  await expect(page.getByRole("button", { name: "Next tip" })).toBeDisabled();
  await page.getByLabel("Split prime").selectOption("19");
  await page.getByLabel("Gear prime").selectOption("5");
  await expect(page.locator("#prime-lobes")).toHaveText("1");
  await expect(page.locator("#prime-total")).toHaveText("0");
  await expect(page.locator("#cursor")).toContainText("Stationary at tooth 0");
  await expect(page.getByRole("button", { name: "Next tip" })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
