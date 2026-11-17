import { expect, test } from "@playwright/test";

/**
 * Progress tab: weight logging with trend chart, strength per exercise after a
 * finished workout, nutrition and training consistency cards. Uses the same
 * registered account as library.spec.ts (E2E_REGISTER_EMAIL, onboarding done).
 */
const email = process.env.E2E_REGISTER_EMAIL;
const password = "correct-horse-battery-staple-42";

test.describe("progress", () => {
  test.skip(!email, "E2E_REGISTER_EMAIL not set");
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/today$/);
  });

  test("a finished workout feeds the strength chart", async ({ page }) => {
    await page.goto("/train");
    // The route streams in behind the loading skeleton: wait for real content before branching.
    await expect(page.getByRole("heading", { name: "This week" })).toBeVisible();
    const startToday = page.getByRole("button", { name: /^Start / });
    const continueWorkout = page.getByRole("button", { name: "Continue workout" });
    const trainAnyway = page.getByText("Train anyway");
    let started = false;
    if (await continueWorkout.count()) {
      await continueWorkout.first().click();
      started = true;
    } else if (await startToday.count()) {
      await startToday.first().click();
      started = true;
    } else if (await trainAnyway.count()) {
      await trainAnyway.click();
      await page.getByRole("button", { name: /^(Upper|Lower) [AB]$/ }).first().click();
      started = true;
    }
    // Otherwise today's workout is already finished (a re-run): the data below exists already.
    if (started) {
      await expect(page).toHaveURL(/\/train\/session\//);
      await page.getByLabel("Set 1 weight").first().fill("40");
      await page.getByLabel("Set 1 reps").first().fill("10");
      await page.getByRole("button", { name: "Complete set 1" }).first().click();
      await expect(page.getByRole("button", { name: "Mark set 1 incomplete" }).first()).toBeVisible();
      await page.getByRole("button", { name: "Finish workout" }).click();
      await expect(page.getByText(/^Finished · /)).toBeVisible();
    }

    await page.goto("/progress");
    await expect(page.getByRole("heading", { name: "Strength" })).toBeVisible();
    await expect(page.getByLabel("Exercise")).toBeVisible();
    await expect(page.getByRole("img", { name: "Est. 1RM" })).toBeVisible();
    await expect(page.getByText(/Best 40 kg × 10/).first()).toBeVisible();
  });

  test("logging weights shows the latest value, the trend chart and the table", async ({ page }) => {
    await page.goto("/progress");
    await page.getByLabel("Weight (kg)").fill("74");
    await page.getByLabel("Date").fill(yesterday());
    await page.getByRole("button", { name: "Log weight" }).click();
    // The action redirects back here; the form resets once the new data is in.
    await expect(page.getByLabel("Weight (kg)")).toHaveValue("");

    await page.getByLabel("Weight (kg)").fill("73.4");
    await page.getByRole("button", { name: "Log weight" }).click();
    await expect(page.getByLabel("Weight (kg)")).toHaveValue("");
    await expect(page.getByText("73.4", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("img", { name: /Measurements/ })).toBeVisible();
    await page.getByText("Show values").click();
    await expect(page.getByRole("cell", { name: "74.0" }).first()).toBeVisible();
    await expect(page.getByText(/Trend \d+\.\d kg/)).toBeVisible();

    await expect(page.getByRole("heading", { name: "Nutrition" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Training" })).toBeVisible();
    await expect(page.getByText(/1-week streak/)).toBeVisible();
    await page.screenshot({ path: "test-results/progress-iphone.png", fullPage: true });
  });

  test("an invalid weight shows the validation message", async ({ page }) => {
    await page.goto("/progress?error=weight");
    await expect(page.getByRole("alert").filter({ hasText: "Enter a weight" })).toHaveText("Enter a weight between 20 and 400 kg.");
  });
});

function yesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}
