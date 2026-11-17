import { expect, test } from "@playwright/test";

/**
 * Registration with an invite code, against a real database. Requires the
 * server under test to run with REGISTRATION_INVITE_CODE set to the same value
 * as E2E_INVITE_CODE, and a throwaway address in E2E_REGISTER_EMAIL (remove it
 * afterwards with `pnpm tsx scripts/remove-user.ts --email … --yes`).
 */
const inviteCode = process.env.E2E_INVITE_CODE;
const email = process.env.E2E_REGISTER_EMAIL;
const password = "correct-horse-battery-staple-42";

test.describe("registration", () => {
  test.skip(!inviteCode || !email, "E2E_INVITE_CODE / E2E_REGISTER_EMAIL not set");
  test.describe.configure({ mode: "serial" });

  test("the register page is reachable without a session and rejects a wrong invite code", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await page.getByLabel("Name").fill("Friend");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByLabel("Invite code").fill("definitely-not-the-code");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("That invite code is not valid.")).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("a valid invite code creates the account, seeds a plan and lands in onboarding", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Name").fill("Friend");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByLabel("Invite code").fill(inviteCode!);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole("heading", { name: "Let's set you up" })).toBeVisible();

    await page.getByLabel("Height (cm)").fill("182");
    await page.getByLabel("Weight today (kg)").fill("80");
    await page.getByLabel("Birth date").fill("1994-02-10");
    await page.getByLabel("Formula basis").selectOption("male");
    await page.getByLabel("Typical activity").selectOption("moderate");
    await page.getByLabel("Goal pace").selectOption("lean_gain");
    await page.getByRole("button", { name: "Continue to targets" }).click();
    await expect(page).toHaveURL(/\/onboarding\/goals$/);
    await page.getByRole("button", { name: "Save targets and start" }).click();
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole("heading", { name: /Friend/ })).toBeVisible();

    // The new account has its own four templates and the default week.
    await page.goto("/train");
    await expect(page.getByRole("link", { name: /^Lower A/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Upper B/ })).toBeVisible();
    await expect(page.getByText(/Mon Lower A · Tue Upper A · Wed rest · Thu Lower B · Fri Upper B/)).toBeVisible();
  });

  test("the friend can change their own training week in Settings", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/today$/);

    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Training week" })).toBeVisible();
    await page.getByLabel("Wednesday").selectOption({ label: "Upper A" });
    await page.getByLabel("Tuesday").selectOption({ label: "Rest" });
    await page.getByRole("button", { name: "Save training week" }).click();
    await expect(page).toHaveURL(/\/train$/);
    await expect(page.getByText(/Mon Lower A · Tue rest · Wed Upper A · Thu Lower B · Fri Upper B/)).toBeVisible();
  });

  test("favorites are per account", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/today$/);

    await page.goto("/food/add?slot=breakfast&q=banana");
    await page.getByRole("button", { name: "Add to favorites" }).first().click();
    // The toggle redirects back to the same search; wait for the new state before moving on.
    await expect(page.getByRole("button", { name: "Remove from favorites" }).first()).toBeVisible();
    await page.goto("/food/add?slot=breakfast");
    await expect(page.getByRole("heading", { name: "Favorites" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Banana/ }).first()).toBeVisible();
  });
});
