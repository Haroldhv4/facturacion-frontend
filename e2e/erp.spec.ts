import { test, expect, type Page } from "@playwright/test";
const company = "11111111-1111-4111-8111-111111111111";
const branch = "22222222-2222-4222-8222-222222222222";
const customer = "33333333-3333-4333-8333-333333333333";
async function setup(
  page: Page,
  permissions = [
    "customer:read",
    "customer:write",
    "branch:read",
    "report:read",
    "commercial:read",
    "commercial:write",
    "payment:read",
    "payment:write",
    "company:read",
  ],
) {
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    let body: any = [];
    if (url.pathname.endsWith("/login"))
      body = {
        accessToken: "test-access",
        refreshToken: "test-refresh",
        tokenType: "Bearer",
        expiresIn: 900,
      };
    else if (url.pathname.endsWith("/me/companies"))
      body = [
        { id: company, legalName: "Empresa de pruebas", permissions },
        {
          id: "44444444-4444-4444-8444-444444444444",
          legalName: "Segunda empresa",
          permissions: [],
        },
      ];
    else if (url.pathname.endsWith("/branches"))
      body = {
        content: [
          { id: branch, code: "001", name: "Matriz", status: "ACTIVE" },
        ],
        page: 0,
        size: 100,
        totalElements: 1,
      };
    else if (url.pathname.endsWith("/reports/totals"))
      body = {
        documents: 2,
        total: 115,
        net: 100,
        tax: 15,
        paid: 50,
        balance: 65,
      };
    else if (url.pathname.endsWith("/customers"))
      body = {
        content: [
          {
            id: customer,
            legalName: "Cliente de pruebas",
            identification: "1234567890",
            personType: "NATURAL",
            identificationType: "CEDULA",
            status: "ACTIVE",
            version: 2,
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
      };
    await route.fulfill({ json: body });
  });
  await page.goto("/");
  await page.getByLabel("Correo electrónico").fill("qa@example.test");
  await page
    .getByLabel("Contraseña *", { exact: true })
    .fill("example-password");
  await page.getByRole("button", { name: /Entrar/ }).click();
  await expect(
    page.getByRole("heading", { name: "Vista general" }),
  ).toBeVisible();
  await page.getByLabel("Empresa", { exact: true }).selectOption(company);
  await page.getByLabel("Sucursal", { exact: true }).selectOption(branch);
}
async function navigate(page: Page, label: string) {
  if (await page.getByRole("button", { name: "Abrir navegación" }).isVisible())
    await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: label, exact: true })
    .click();
}
test("login, indicadores reales, cambio de empresa y logout", async ({
  page,
}) => {
  await setup(page);
  await expect(
    page.getByText("$115,00").or(page.getByText("$115.00")),
  ).toBeVisible();
  await page
    .getByLabel("Empresa", { exact: true })
    .selectOption("44444444-4444-4444-8444-444444444444");
  await expect(
    page.getByText("$115,00").or(page.getByText("$115.00")),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(
    page.getByRole("heading", { name: "Inicia sesión" }),
  ).toBeVisible();
});
test("consulta y edición conserva versión y exige confirmación", async ({
  page,
}) => {
  await setup(page);
  await navigate(page, "Clientes");
  await page.getByRole("button", { name: "Consultar", exact: true }).click();
  await page.getByRole("button", { name: "Seleccionar", exact: true }).click();
  await page
    .getByRole("button", { name: "Editar cliente", exact: true })
    .click();
  await expect(page.getByLabel("Versión")).toHaveValue("2");
  await page.getByLabel("Razón social").fill("Cliente actualizado");
  await page.getByRole("button", { name: "Revisar operación" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const pending = page.waitForRequest((r) => r.method() === "PUT");
  await page.getByRole("button", { name: "Confirmar operación" }).click();
  expect((await pending).postDataJSON().version).toBe(2);
  await expect(
    page.getByText("Operación completada correctamente."),
  ).toBeVisible();
});
test("rol de lectura oculta escritura y bloquea ruta directa de usuarios", async ({
  page,
}) => {
  await setup(page, ["customer:read", "branch:read"]);
  await navigate(page, "Clientes");
  await expect(
    page.getByRole("button", { name: "Nuevo cliente", exact: true }),
  ).toHaveCount(0);
  await page.evaluate(() => {
    history.pushState({}, "", "/users");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(
    page.getByText("No tienes permiso para esta operación."),
  ).toBeVisible();
});
test("sin desbordamiento en login y dashboard", async ({ page }) => {
  await setup(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/dashboard-${test.info().project.name}.png`,
    fullPage: true,
  });
});
test("error de red visible y reintento disponible", async ({ page }) => {
  await setup(page);
  await page.route("**/customers?**", (route) => route.abort());
  await navigate(page, "Clientes");
  await page.getByRole("button", { name: "Consultar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("conexión");
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
});
