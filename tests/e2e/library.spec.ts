import { expect, test } from "@playwright/test";

/**
 * Exercise library and translated training screens, as a registered account
 * (run registration.spec.ts first with the same E2E_REGISTER_EMAIL).
 */
const email = process.env.E2E_REGISTER_EMAIL;
const password = "correct-horse-battery-staple-42";

test.describe("library and languages", () => {
  test.skip(!email, "E2E_REGISTER_EMAIL not set");
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/today$/);
  });

  test("the library lists muscle groups and adds an exercise to a workout", async ({ page }) => {
    await page.goto("/train/library");
    await expect(page.getByRole("heading", { name: "What to train" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Chest", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Barbell bench press" })).toBeVisible();

    const row = page.locator("li", { has: page.getByRole("link", { name: "Hack squat" }) }).first();
    await row.getByLabel("Add to").selectOption({ label: "Lower A" });
    await row.getByRole("button", { name: "Add" }).click();
    await expect(page).toHaveURL(/\/train\/library/);
    await expect(row.getByText("Lower A · in your plan")).toBeVisible();
  });

  test("German: translated screens and exercise names", async ({ page }) => {
    await page.goto("/settings");
    await page.getByRole("button", { name: "Deutsch" }).click();
    await expect(page.getByRole("heading", { name: "Einstellungen" })).toBeVisible();
    await page.goto("/train/library");
    await expect(page.getByRole("heading", { name: "Was trainieren" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Beinpresse" })).toBeVisible();
    await page.goto("/train/exercise/leg-press");
    await expect(page.getByRole("heading", { name: "Beinpresse" })).toBeVisible();
    await expect(page.getByText("Füße schulterbreit, in der Mitte der Plattform.")).toBeVisible();
  });

  test("Arabic: right-to-left screens and exercise names, then back to English", async ({ page }) => {
    await page.goto("/settings");
    await page.getByRole("button", { name: "العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "الإعدادات" })).toBeVisible();
    await page.goto("/train/library");
    await expect(page.getByRole("heading", { name: "ماذا تتمرّن" })).toBeVisible();
    await expect(page.getByRole("link", { name: "ضغط الأرجل" })).toBeVisible();
    await page.goto("/food/add?slot=breakfast&q=الدجاج");
    await expect(page.getByRole("link", { name: /Chicken, breast/ }).first()).toBeVisible();

    await page.goto("/settings");
    await page.getByRole("button", { name: "English" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });
});
