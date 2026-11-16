import { expect, test } from "@playwright/test";

/**
 * Authenticated end-to-end flow against a real database. Runs only when
 * E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD are provided (a provisioned user whose
 * onboarding has not been completed yet). Exercises: password login, onboarding
 * profile + estimated targets, Today, Settings goal versioning, sign out.
 */
const email = process.env.E2E_OWNER_EMAIL;
const password = process.env.E2E_OWNER_PASSWORD;

test.describe("owner flow", () => {
  test.skip(!email || !password, "E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD not set");
  test.describe.configure({ mode: "serial" });

  test("login with password lands on onboarding for a fresh account", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole("heading", { name: "Let's set you up" })).toBeVisible();
  });

  test("onboarding saves profile, estimates targets and reaches Today", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/onboarding$/);

    await page.getByLabel("Name (optional)").fill("Test Owner");
    await page.getByLabel("Height (cm)").fill("177");
    await page.getByLabel("Weight today (kg)").fill("70");
    await page.getByLabel("Birth date").fill("1996-05-01");
    await page.getByLabel("Formula basis").selectOption("male");
    await page.getByLabel("Typical activity").selectOption("moderate");
    await page.getByLabel("Goal pace").selectOption("recomposition");
    await page.getByRole("button", { name: "Continue to targets" }).click();

    await expect(page).toHaveURL(/\/onboarding\/goals$/);
    await expect(page.getByRole("heading", { name: "Daily targets" })).toBeVisible();
    const kcal = page.getByLabel("Energy (kcal/day)");
    await expect(kcal).toHaveValue(/^\d{4}$/);
    await expect(page.getByLabel("Protein (g)")).toHaveValue("130");

    await page.getByRole("button", { name: "Save targets and start" }).click();
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole("heading", { name: /Test Owner/ })).toBeVisible();
    await expect(page.getByText("of 130 g")).toBeVisible();
  });

  test("settings creates a new goal version and sign out works", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/today$/);

    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await page.getByLabel("Protein (g)").fill("140");
    await page.getByRole("button", { name: "Save new targets" }).click();
    await expect(page.getByText("Goals saved.")).toBeVisible();
    await expect(page.getByText(/P 140/).first()).toBeVisible();

    await page.goto("/today");
    await expect(page.getByText("of 140 g")).toBeVisible();

    await page.goto("/settings");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/today");
    await expect(page).toHaveURL(/\/login/);
  });
});
