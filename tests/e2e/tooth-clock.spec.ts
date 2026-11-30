import { expect, test } from "@playwright/test";

test("inspect lobe tips, then apply the chosen phase to the drawing", async ({ page }) => {
  await page.goto("/#at0");
  await page.getByRole("button", { name: "Tooth clock" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Next lobe tip" }).click();
  await expect(dialog.locator("[data-plate]")).toHaveText("36 / 96");
  await expect(dialog.locator("[data-gear]")).toHaveText("0 / 36");
  await expect(page.locator("#mechanism")).toHaveAttribute("data-tooth", "0");
  await dialog.getByRole("button", { name: "Use this position" }).click();
  await expect(page.locator("#mechanism")).toHaveAttribute("data-tooth", "36");
  await page.reload();
  await expect(page.locator("#progress-text")).toHaveText("36 / 288 teeth");
});

test("clock wraps at closure and negative positions, shared factors match multiplicities", async ({ page }) => {
  await page.goto("/#drag-atn1");
  await page.getByRole("button", { name: "Tooth clock" }).click();
  await expect(page.locator("#clock-tooth")).toHaveText("287 / 288");
  await page.getByRole("button", { name: "Next tooth", exact: true }).click();
  await expect(page.locator("#clock-tooth")).toHaveText("288 / 288");
  await expect(page.locator("[data-plate]")).toHaveText("0 / 96");
  await expect(page.locator("[data-gear]")).toHaveText("0 / 36");
  await page.getByRole("button", { name: "Next lobe tip" }).click();
  await expect(page.locator("#clock-tooth")).toHaveText("36 / 288");
  await page.keyboard.press("Escape");
  await expect(page.locator("#mechanism")).toHaveAttribute("data-tooth", "-1");
  await page.locator("#metric-factor").click();
  await expect(page.locator(".factor-rows mark")).toHaveText(["2 × 2 × 3", "2 × 2 × 3"]);
  await page.goto("/#plate100-gear37-base12");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.locator("#metric-factor").click();
  await expect(page.getByRole("dialog")).toContainText("share no prime factors");
});
