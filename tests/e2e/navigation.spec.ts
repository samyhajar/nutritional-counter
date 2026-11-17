import { expect, test } from "@playwright/test";

/**
 * Navigation performance guard: app routes are dynamic, so they are only
 * prefetched when a loading boundary exists. This test fails if someone removes
 * `src/app/(app)/loading.tsx` and tab taps go back to blocking on the server.
 */
const email = process.env.E2E_REGISTER_EMAIL;
const password = "correct-horse-battery-staple-42";

test.describe("navigation", () => {
  test.skip(!email, "E2E_REGISTER_EMAIL not set");

  test("tab routes are prefetched and tab taps render the next screen", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await expect(page).toHaveURL(/\/today$/);

    const prefetch = page.waitForRequest((req) => new URL(req.url()).pathname === "/train" && req.headers()["next-router-prefetch"] === "1", { timeout: 10_000 });
    await page.reload();
    await prefetch;

    await page.getByRole("link", { name: "Train" }).click();
    await expect(page).toHaveURL(/\/train$/);
    await expect(page.getByRole("heading", { name: "Train" })).toBeVisible();
  });
});
