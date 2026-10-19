import { expect, type Page, type APIRequestContext } from "@playwright/test";
import { randomUUID, randomInt } from "node:crypto";
export const key = () => randomUUID();
export const day = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const base = process.env.ACCEPTANCE_API_URL!;
export const password = process.env.ACCEPTANCE_PASSWORD!;
export const email = "acceptance@example.test";
export const ruc = () => String(randomInt(1000000000, 9999999999)) + "001";
export class API {
  constructor(
    public http: APIRequestContext,
    public token: string,
  ) {}
  async response(method: string, path: string, data?: unknown) {
    return this.http.fetch(base + "/api/v1" + path, {
      method,
      data,
      headers: { Authorization: "Bearer " + this.token },
    });
  }
  async call(method: string, path: string, data?: unknown): Promise<any> {
    const response = await this.response(method, path, data);
    expect(
      response.ok(),
      method + " " + path + " HTTP " + response.status(),
    ).toBeTruthy();
    return response.status() === 204 ? undefined : response.json();
  }
}
export async function login(page: Page, user = email, secret = password) {
  await page.goto("/");
  await page.getByLabel("Correo electrónico").fill(user);
  await page.locator('[name="password"]').fill(secret);
  const response = page.waitForResponse(
    (r) => r.url().endsWith("/auth/login") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: /Entrar a mi espacio/ }).click();
  expect((await response).status()).toBe(200);
  await expect(page.getByLabel("Empresa", { exact: true })).toBeVisible();
  return (await response).json();
}
export async function nav(page: Page, title: string) {
  const toggle = page.getByRole("button", { name: "Abrir navegación" });
  if (await toggle.isVisible()) await toggle.click();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: title, exact: true })
    .click();
}
export async function context(page: Page, company: string, branch?: string) {
  await page.getByLabel("Empresa", { exact: true }).selectOption(company);
  if (branch) {
    const control = page.getByLabel("Sucursal", { exact: true });
    if ((await control.evaluate((el) => el.tagName)) === "SELECT")
      await control.selectOption(branch);
    else {
      await control.fill(branch);
      await control.press("Tab");
    }
  }
}
export async function fields(page: Page, values: Record<string, unknown>) {
  for (const [name, value] of Object.entries(values)) {
    const field = page.locator('[name="' + name + '"]');
    const tag = await field.evaluate((el) => el.tagName);
    if (typeof value === "boolean") await field.setChecked(value);
    else if (tag === "SELECT") await field.selectOption(String(value));
    else await field.fill(String(value));
  }
}
export async function operation(
  page: Page,
  title: string,
  values: Record<string, unknown>,
  suffix: string,
  method = "POST",
): Promise<any> {
  await page.getByRole("button", { name: title, exact: true }).click();
  await fields(page, values);
  const response = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname.endsWith(suffix) &&
      r.request().method() === method,
  );
  await page.getByRole("button", { name: "Revisar operación" }).click();
  await page.getByRole("button", { name: "Confirmar operación" }).click();
  const received = await response;
  expect(received.ok(), title + " HTTP " + received.status()).toBeTruthy();
  await expect(
    page.getByText("Operación completada correctamente.", { exact: true }),
  ).toBeVisible();
  return received.status() === 204 ? undefined : received.json();
}
export async function seed(api: API) {
  const company = await api.call("POST", "/companies", {
    ruc: ruc(),
    legalName: "Synthetic " + key(),
  });
  const root = "/companies/" + company.id;
  const branch = await api.call("POST", root + "/branches", {
    code: "001",
    name: "Synthetic branch",
  });
  return { company, branch, root };
}
