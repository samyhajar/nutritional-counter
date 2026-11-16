import { expect, test } from "@playwright/test";

test.describe("auth guard", () => {
  test("unauthenticated visit to an app screen redirects to login", async ({ page }) => {
    const response = await page.goto("/today");
    expect(response?.ok()).toBe(true);
    await expect(page).toHaveURL(/\/login\?next=%2Ftoday$/);
    await expect(page.getByRole("heading", { name: "Nutritional Counter" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
  });

  test("root redirects to login when signed out", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("protected HTML is never cacheable", async ({ request }) => {
    const response = await request.get("/settings", { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers()["location"]).toContain("/login");
  });

  test("security headers are present", async ({ request }) => {
    const response = await request.get("/login");
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });
});

test.describe("PWA", () => {
  test("manifest is served with icons and standalone display", async ({ request }) => {
    const response = await request.get("/manifest.webmanifest");
    expect(response.ok()).toBe(true);
    const manifest = await response.json();
    expect(manifest.name).toBe("Nutritional Counter");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/today");
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
  });

  test("service worker and icons are reachable", async ({ request }) => {
    expect((await request.get("/sw.js")).ok()).toBe(true);
    expect((await request.get("/icons/apple-touch-icon.png")).ok()).toBe(true);
  });

  test("login page declares apple web app metadata", async ({ page }) => {
    await page.goto("/login");
    // Next 16 emits the standards-based tag, which iOS honours (17.4+).
    await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute("content", "yes");
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "Nutrition");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
  });
});
