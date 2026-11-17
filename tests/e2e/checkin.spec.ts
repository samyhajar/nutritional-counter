import { expect, test, type Page } from "@playwright/test";

/**
 * Daily check-in on Today and its effect: a low-recovery check-in is shown as
 * such, feeds the workout suggestion ("keep the load"), and appears in the
 * Progress recovery card. Uses the registered account from library.spec.ts.
 */
const email = process.env.E2E_REGISTER_EMAIL;
const password = "correct-horse-battery-staple-42";

test.describe("daily check-in", () => {
  test.skip(!email, "E2E_REGISTER_EMAIL not set");
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/today$/);
  });

  test("saving a low-recovery check-in updates Today and Progress", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Daily check-in" })).toBeVisible();
    // A previous run may have saved one already: open the editor in that case.
    const edit = page.getByText("Edit", { exact: true });
    if (await edit.isVisible()) await edit.click();
    await pick(page, "energy", 1);
    await pick(page, "soreness", 5);
    await pick(page, "sleepQuality", 2);
    await page.getByLabel("Hours slept").fill("5.5");
    await page.getByRole("button", { name: "Save check-in" }).click();

    await expect(page.getByText("Checked in: energy 1/5, soreness 5/5, sleep 2/5, 5.5 h")).toBeVisible();
    await expect(page.getByText("Recovery looks low: today's suggestions keep the weights.")).toBeVisible();

    await page.goto("/progress");
    await expect(page.getByRole("heading", { name: "Recovery" })).toBeVisible();
    await expect(page.getByText(/1 check-ins in the last 7 days/)).toBeVisible();
    await expect(page.getByText(/Energy 1\/5 · Soreness 5\/5 · Sleep 2\/5 · 5.5 h sleep/)).toBeVisible();
  });

  test("a good check-in replaces the same day's entry", async ({ page }) => {
    await page.getByText("Edit", { exact: true }).click();
    await pick(page, "energy", 4);
    await pick(page, "soreness", 2);
    await pick(page, "sleepQuality", 4);
    await page.getByRole("button", { name: "Save check-in" }).click();
    await expect(page.getByText(/Checked in: energy 4\/5, soreness 2\/5, sleep 4\/5/)).toBeVisible();
    await expect(page.getByText("Recovery looks fine.")).toBeVisible();
  });

  test("an invalid check-in shows the validation message", async ({ page }) => {
    await page.goto("/today?error=checkin");
    await expect(page.getByRole("alert").filter({ hasText: "Pick a value" })).toBeVisible();
  });
});

/** The radios are visually hidden; tap the pill (label) like a user would, then confirm the radio is checked. */
async function pick(page: Page, name: string, value: number) {
  const pill = page.locator(`label:has(input[name="${name}"][value="${value}"])`);
  // Centre it first: scrolled to the bottom edge it would sit under the fixed tab bar.
  await pill.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await pill.click();
  await expect(page.locator(`input[name="${name}"][value="${value}"]`)).toBeChecked();
}
