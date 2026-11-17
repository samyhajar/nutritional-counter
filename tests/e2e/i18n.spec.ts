import { expect, test } from "@playwright/test";

/** Language switching needs no account: the login page carries the switcher. */
test.describe("language", () => {
  test("switches the login page to German and Arabic, with RTL for Arabic", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("button", { name: "Sign in with password" })).toBeVisible();

    await page.getByRole("button", { name: "Deutsch" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.getByRole("button", { name: "Mit Passwort anmelden" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Konto erstellen" })).toBeVisible();

    await page.getByRole("button", { name: "العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("button", { name: "تسجيل الدخول بكلمة المرور" })).toBeVisible();

    // The choice sticks across navigation.
    await page.goto("/register");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.getByRole("heading", { name: "أنشئ حسابك" })).toBeVisible();

    await page.getByRole("button", { name: "English" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });
});
