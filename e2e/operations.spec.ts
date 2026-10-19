import { test, expect, type Page } from "@playwright/test";
const company = "11111111-1111-4111-8111-111111111111";
const branch = "22222222-2222-4222-8222-222222222222";
const id = "33333333-3333-4333-8333-333333333333";
async function boot(page: Page) {
  await page.route("**/api/v1/**", async (r) => {
    const p = new URL(r.request().url()).pathname;
    await r.fulfill({
      json: p.endsWith("/login")
        ? {
            accessToken: "test",
            refreshToken: "refresh",
            expiresIn: 900,
            tokenType: "Bearer",
          }
        : p.endsWith("/me/companies")
          ? [
              {
                id: company,
                legalName: "QA",
                permissions: [
                  "branch:read",
                  "purchase:read",
                  "purchase:write",
                  "commercial:read",
                  "commercial:write",
                  "payment:read",
                  "payment:write",
                  "sri:read",
                ],
              },
            ]
          : p.endsWith("/branches")
            ? {
                content: [
                  { id: branch, name: "QA", code: "001", status: "ACTIVE" },
                ],
                totalElements: 1,
              }
            : [],
    });
  });
  await page.goto("/");
  await page.getByLabel("Correo electrónico").fill("qa@example.test");
  await page.getByLabel("Contraseña *", { exact: true }).fill("test-password");
  await page.getByRole("button", { name: /Entrar/ }).click();
  await page.getByLabel("Empresa", { exact: true }).selectOption(company);
  await page.getByLabel("Sucursal", { exact: true }).selectOption(branch);
}
async function nav(page: Page, name: string) {
  const toggle = page.getByRole("button", { name: "Abrir navegación" });
  if (await toggle.isVisible()) await toggle.click();
  await page
    .getByRole("navigation")
    .getByRole("link", { name, exact: true })
    .click();
}
test("pago conserva requestId al reintentar respuesta perdida", async ({
  page,
}) => {
  await boot(page);
  const bodies: any[] = [];
  await page.route("**/payments/documents/*", async (r) => {
    if (r.request().method() !== "POST") return r.fulfill({ json: [] });
    bodies.push(r.request().postDataJSON());
    if (bodies.length === 1) return r.abort();
    return r.fulfill({ json: { id, amount: 12 } });
  });
  await nav(page, "Pagos");
  await page
    .getByRole("button", { name: "Registrar pago", exact: true })
    .click();
  await page.getByLabel("Documento *", { exact: true }).fill(id);
  await page.getByLabel("Método de pago *", { exact: true }).fill(id);
  await page.getByLabel("Importe *", { exact: true }).fill("12");
  await page.getByRole("button", { name: "Revisar operación" }).click();
  await page.getByRole("button", { name: "Confirmar operación" }).click();
  await expect(page.getByRole("alert")).toContainText("conexión");
  await page.getByRole("button", { name: "Revisar operación" }).click();
  await page.getByRole("button", { name: "Confirmar operación" }).click();
  await expect(
    page.getByText("Operación completada correctamente."),
  ).toBeVisible();
  expect(bodies).toHaveLength(2);
  expect(bodies[0].requestId).toBe(bodies[1].requestId);
  expect(bodies[0].amount).toBe(12);
});
for (const kind of ["PURCHASE", "SALE"])
  test(`crea ${kind} con líneas y confirmación`, async ({ page }) => {
    await boot(page);
    await nav(page, "Compras y ventas");
    await page
      .getByRole("button", { name: "Nuevo documento", exact: true })
      .click();
    await page.getByLabel("Bodega *", { exact: true }).fill(id);
    await page
      .getByRole("combobox", { name: "Tipo *", exact: true })
      .selectOption(kind);
    await page.getByLabel("Cliente / proveedor *", { exact: true }).fill(id);
    await page.getByLabel("Producto *", { exact: true }).fill(id);
    await page.getByLabel("Cantidad *", { exact: true }).fill("2");
    await page.getByLabel("Precio unitario *", { exact: true }).fill("10");
    await page.getByLabel("Descuento *", { exact: true }).fill("0");
    await page.getByRole("button", { name: "Revisar operación" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const sent = page.waitForRequest(
      (r) => r.method() === "POST" && r.url().endsWith("/documents"),
    );
    await page.getByRole("button", { name: "Confirmar operación" }).click();
    const body = (await sent).postDataJSON();
    expect(body.kind).toBe(kind);
    expect(body.lines).toEqual([
      { productId: id, quantity: 2, unitPrice: 10, discount: 0 },
    ]);
    expect(body.requestId).toMatch(/^[a-f0-9-]{36}$/);
    await expect(
      page.getByText("Operación completada correctamente."),
    ).toBeVisible();
  });
test("SRI informa estados y descarga con autorización", async ({ page }) => {
  await boot(page);
  await nav(page, "Facturación SRI");
  await expect(page.getByText(/Solo AUTHORIZED significa/)).toBeVisible();
  await page
    .getByRole("button", { name: "Descargar XML", exact: true })
    .click();
  await page.getByLabel("Identificador *", { exact: true }).fill(id);
  await page
    .getByRole("combobox", { name: "Tipo de XML *", exact: true })
    .selectOption("GENERATED");
  await page.route("**/artifacts/GENERATED", async (r) => {
    expect(r.request().headers().authorization).toBe("Bearer test");
    expect(r.request().url()).not.toContain("test-access");
    await r.fulfill({ body: "<factura/>", contentType: "application/xml" });
  });
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Consultar", exact: true }).click();
  expect((await downloaded).suggestedFilename()).toBe("comprobante.xml");
});
