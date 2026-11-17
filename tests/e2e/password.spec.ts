import { expect, test, type Page } from "@playwright/test";

/**
 * Password handling without email: the login screen points to the owner for a
 * forgotten password, and a signed-in user can change their own password under
 * Settings › Security. Uses the throwaway account from library.spec.ts and
 * restores its password at the end.
 */
const email = process.env.E2E_REGISTER_EMAIL;
const password = "correct-horse-battery-staple-42";
const changed = "staple-battery-horse-correct-24";

test.describe("passwords", () => {
  test.skip(!email, "E2E_REGISTER_EMAIL not set");
  // Changing the password signs the account out of every other session, so two
  // projects running this at once would log each other out: one project is enough.
  test.skip(({ isMobile }) => !isMobile, "runs in the iphone project only");
  test.describe.configure({ mode: "serial" });

  test("the login screen explains how to recover a forgotten password", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Forgot your password? Ask the person who runs this app to reset it; no emails are sent.")).toBeVisible();
  });

  test("changing the password rejects a wrong current password, then works and signs in with the new one", async ({ page }) => {
    // A previous run that failed after changing the password leaves the account on `changed`.
    const current = (await trySignIn(page, password)) ? password : changed;
    if (current === changed) await signIn(page, changed);
    await page.goto("/settings");
    await page.locator("summary", { hasText: "Change password" }).click();

    await page.getByLabel("Current password").fill("not-the-current-password");
    await page.getByLabel("New password", { exact: true }).fill(changed);
    await page.getByLabel("Repeat new password").fill(changed);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "The current password is not correct." })).toBeVisible();

    await page.getByLabel("Current password").fill(current);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Password changed." })).toBeVisible();

    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
    await signIn(page, changed);

    // Restore the original password so the other suites keep working.
    await page.goto("/settings");
    await page.locator("summary", { hasText: "Change password" }).click();
    await page.getByLabel("Current password").fill(changed);
    await page.getByLabel("New password", { exact: true }).fill(password);
    await page.getByLabel("Repeat new password").fill(password);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Password changed." })).toBeVisible();
  });
});

async function signIn(page: Page, pw: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(pw);
  await page.getByRole("button", { name: "Sign in with password" }).click();
  await expect(page).toHaveURL(/\/today$/);
}

/** Like signIn, but reports a rejected password instead of failing the test. */
async function trySignIn(page: Page, pw: string): Promise<boolean> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(pw);
  await page.getByRole("button", { name: "Sign in with password" }).click();
  const rejected = page.getByRole("alert").filter({ hasText: /Sign-in failed|Too many attempts/ });
  await expect(rejected.or(page.getByRole("heading", { name: "Daily check-in" }))).toBeVisible();
  return /\/today$/.test(page.url());
}
