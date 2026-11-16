import { expect, test } from "@playwright/test";

/**
 * Diary flow against a real database. Requires the same E2E_OWNER_* account as
 * owner-flow.spec.ts, already onboarded (run the specs in file order).
 */
const email = process.env.E2E_OWNER_EMAIL;
const password = process.env.E2E_OWNER_PASSWORD;

test.describe("food diary", () => {
  test.skip(!email || !password, "E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD not set");
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/(today|onboarding)/);
  });

  test("Scenario A: three eggs → diary totals, edit to four, delete", async ({ page }) => {
    await page.goto("/food/add?slot=breakfast&q=egg");
    await expect(page.getByRole("heading", { name: "Generic foods" })).toBeVisible();
    await page.getByRole("link", { name: /^Egg, raw/ }).first().click();
    await expect(page.getByRole("heading", { name: "Egg, raw" })).toBeVisible();

    await expect(page.getByRole("button", { name: "Serving", pressed: true })).toBeVisible();
    await page.getByLabel("How many").fill("3");
    // 63 g large egg × 3 = 189 g at 140 kcal/100 g ≈ 265 kcal
    await expect(page.getByText("189 g")).toBeVisible();
    await page.getByRole("button", { name: "Add to diary" }).click();

    await expect(page).toHaveURL(/\/food\?date=/);
    const row = page.getByRole("link", { name: /Egg, raw/ });
    await expect(row).toBeVisible();
    await expect(row).toContainText("3 × 1 large egg (63 g)");
    await expect(row).toContainText("265 kcal");

    await row.click();
    await page.getByLabel("How many").fill("4");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("link", { name: /Egg, raw/ })).toContainText("4 × 1 large egg");
    await expect(page.getByRole("link", { name: /Egg, raw/ })).toContainText("353 kcal");

    await page.getByRole("link", { name: /Egg, raw/ }).click();
    await page.getByRole("button", { name: "Delete entry" }).click();
    await expect(page.getByRole("link", { name: /Egg, raw/ })).toHaveCount(0);
  });

  test("Scenario C: a saved shake logged twice adds two separate groups", async ({ page }) => {
    // Build the shake from the diary: one scoop of whey as a snack, saved as a meal.
    await page.goto("/food/add?slot=snack&q=whey");
    await page.getByRole("link", { name: /^Whey protein powder/ }).first().click();
    await expect(page.getByRole("button", { name: "Serving", pressed: true })).toBeVisible();
    await page.getByRole("button", { name: "Add to diary" }).click();
    await expect(page.getByRole("link", { name: /Whey protein powder/ })).toHaveCount(1);

    await page.goto("/food/meals");
    await page.getByLabel("Name").fill("Test shake");
    await page.getByLabel("Meal", { exact: true }).last().selectOption("snack");
    await page.getByRole("button", { name: "Save as meal" }).click();
    await expect(page.getByRole("heading", { name: "Test shake" })).toBeVisible();

    // Log it twice from the diary.
    await page.goto("/food");
    await page.getByRole("button", { name: "Log" }).first().click();
    await expect(page).toHaveURL(/\/food\?date=/);
    await page.getByRole("button", { name: "Log" }).first().click();
    await expect(page.getByRole("link", { name: /Whey protein powder/ })).toHaveCount(3);
    // Energy total reflects all three scoops (3 × 30 g × 380 kcal/100 g = 342 kcal).
    await expect(page.getByText(/342 \/ \d+ kcal/)).toBeVisible();
  });

  test("Scenario B: raw and cooked rice are distinct catalog entries", async ({ page }) => {
    await page.goto("/food/add?q=rice%20polished");
    await expect(page.getByRole("link", { name: /Rice polished, cooked/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Rice polished, raw|Reis poliert, trocken/ })).toBeVisible();
  });
});
