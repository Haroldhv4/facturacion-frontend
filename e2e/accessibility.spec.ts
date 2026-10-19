import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("login: accesibilidad automatizada y navegación por teclado @mock", async ({
  page,
}) => {
  await page.goto("/");
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  await page.getByLabel("Correo electrónico").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator('[name="password"]')).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: /Entrar a mi espacio/ }),
  ).toBeFocused();
});
