import {
  render,
  screen,
  waitFor,
  fireEvent,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, it, expect, vi } from "vitest";
import App from "./App";
import { Workspace } from "./Workspace";
import { CompanyRecovery } from "./CompanyRecovery";
import { modules } from "./modules";
import { session } from "./api/client";
const id = "11111111-1111-4111-8111-111111111111";
const branch = "22222222-2222-4222-8222-222222222222";
const permissions = [
  "company:read",
  "company:write",
  "branch:read",
  "branch:write",
  "customer:read",
  "customer:write",
  "report:read",
];
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });
function wrapper(node: React.ReactNode) {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>{node}</MemoryRouter>
    </QueryClientProvider>,
  );
}
function workspace(moduleId = "organization") {
  return wrapper(
    <Workspace
      module={modules.find((m) => m.id === moduleId)!}
      company={id}
      branch={branch}
      permissions={permissions}
    />,
  );
}
afterEach(() => {
  session.set(null);
  vi.unstubAllGlobals();
});
it("alta limpia formulario y consulta lista persistida; el segundo envío es otra intención", async () => {
  const fetcher = vi
    .fn()
    .mockImplementation((_url, options) =>
      Promise.resolve(
        json(
          options?.method === "POST"
            ? { id: branch, name: "Principal", code: "001" }
            : { content: [{ id: branch, name: "Principal", code: "001" }] },
        ),
      ),
    );
  vi.stubGlobal("fetch", fetcher);
  workspace();
  await userEvent.click(screen.getByRole("button", { name: "Nueva sucursal" }));
  await userEvent.type(
    screen.getByLabelText(/Código de establecimiento SRI/),
    "001",
  );
  await userEvent.type(screen.getByLabelText(/Nombre/), "Principal");
  await userEvent.click(
    screen.getByRole("button", { name: "Revisar operación" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Confirmar operación" }),
  );
  await waitFor(() =>
    expect(screen.getByLabelText(/Código de establecimiento SRI/)).toHaveValue(
      "",
    ),
  );
  expect(screen.getByLabelText(/Nombre/)).toHaveValue("");
  expect(await screen.findByRole("cell", { name: "Principal" })).toBeVisible();
  expect(
    fetcher.mock.calls.filter((c) => c[1]?.method === "POST"),
  ).toHaveLength(1);
});
it("rechaza código alfabético y mantiene ceros iniciales como texto", async () => {
  const f = vi.fn();
  vi.stubGlobal("fetch", f);
  workspace();
  await userEvent.click(screen.getByRole("button", { name: "Nueva sucursal" }));
  const input = screen.getByLabelText(/Código de establecimiento SRI/);
  expect(input).toHaveAttribute("inputmode", "numeric");
  expect(input).toHaveAccessibleDescription(/Tres dígitos/);
  await userEvent.type(input, "A01");
  await userEvent.type(screen.getByLabelText(/Nombre/), "Principal");
  await userEvent.click(
    screen.getByRole("button", { name: "Revisar operación" }),
  );
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(f).not.toHaveBeenCalled();
});
it("error HTTP conserva valores; reintento exitoso elimina el error", async () => {
  let attempts = 0;
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockImplementation((_url, o) =>
        Promise.resolve(
          o?.method === "POST"
            ? ++attempts === 1
              ? json({ message: "Duplicado" }, 409)
              : json({ id: branch, code: "002", name: "Principal" })
            : json({ content: [] }),
        ),
      ),
  );
  workspace();
  await userEvent.click(screen.getByRole("button", { name: "Nueva sucursal" }));
  await userEvent.type(
    screen.getByLabelText(/Código de establecimiento SRI/),
    "001",
  );
  await userEvent.type(screen.getByLabelText(/Nombre/), "Principal");
  await userEvent.click(
    screen.getByRole("button", { name: "Revisar operación" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Confirmar operación" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Duplicado");
  expect(screen.getByLabelText(/Nombre/)).toHaveValue("Principal");
  await userEvent.clear(screen.getByLabelText(/Código de establecimiento SRI/));
  await userEvent.type(
    screen.getByLabelText(/Código de establecimiento SRI/),
    "002",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Revisar operación" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Confirmar operación" }),
  );
  await screen.findByText("Operación completada correctamente.");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
it("doble confirmación solo escribe una vez y bloquea cambiar operación", async () => {
  let release!: (value: Response) => void;
  const f = vi.fn().mockImplementation(
    () =>
      new Promise<Response>((r) => {
        release = r;
      }),
  );
  vi.stubGlobal("fetch", f);
  workspace();
  await userEvent.click(screen.getByRole("button", { name: "Crear empresa" }));
  await userEvent.type(screen.getByLabelText(/RUC/), "1799999999001");
  await userEvent.type(screen.getByLabelText(/Razón social/), "QA");
  await userEvent.click(
    screen.getByRole("button", { name: "Revisar operación" }),
  );
  const confirm = screen.getByRole("button", { name: "Confirmar operación" });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  expect(f).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole("button", {
      name: "Nueva sucursal",
      hidden: true,
    }),
  ).toBeDisabled();
  release(json({ id, legalName: "QA" }));
  await screen.findByText("Operación completada correctamente.");
});
it("edición conserva identificador contextual y nueva versión del servidor", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((_u, o) =>
      Promise.resolve(
        json(
          o?.method === "PUT"
            ? { id: branch, name: "Editada", status: "ACTIVE", version: 4 }
            : {
                content: [
                  {
                    id: branch,
                    code: "001",
                    name: "Antes",
                    status: "ACTIVE",
                    version: 3,
                  },
                ],
              },
        ),
      ),
    ),
  );
  workspace();
  await userEvent.click(
    screen.getByRole("button", { name: "Consultar sucursales" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Consultar" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "Seleccionar" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Editar sucursal" }),
  );
  await userEvent.clear(screen.getByLabelText(/Nombre/));
  await userEvent.type(screen.getByLabelText(/Nombre/), "Editada");
  await userEvent.click(
    screen.getByRole("button", { name: "Revisar operación" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Confirmar operación" }),
  );
  await waitFor(() => expect(screen.getByLabelText("Versión")).toHaveValue(4));
  expect(screen.getByLabelText(/Sucursal/)).toHaveValue(branch);
  expect(screen.getByLabelText(/Nombre/)).toHaveValue("Editada");
});
function shellFetch() {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((url: string) =>
      Promise.resolve(
        json(
          url.endsWith("/me/companies")
            ? [
                { id, legalName: "Empresa A", permissions },
                { id: branch, legalName: "Empresa B", permissions: [] },
              ]
            : url.includes("/branches")
              ? {
                  content: [
                    {
                      id: branch,
                      code: "001",
                      name: "Principal",
                      status: "ACTIVE",
                    },
                  ],
                  totalElements: 1,
                }
              : url.includes("/reports/")
                ? { total: 20, paid: 7, balance: 13, documents: 1 }
                : { content: [] },
        ),
      ),
    ),
  );
  session.set({
    accessToken: "synthetic",
    refreshToken: "synthetic-refresh",
    tokenType: "Bearer",
    expiresIn: 600,
  });
}
it("shell selecciona contexto, consulta cifras, cambia tema y empresa sin retener datos", async () => {
  shellFetch();
  wrapper(<App />);
  await screen.findByRole("option", { name: "Empresa A" });
  await userEvent.selectOptions(screen.getByLabelText("Empresa"), id);
  await screen.findByRole("option", { name: "001 · Principal" });
  await userEvent.selectOptions(screen.getByLabelText("Sucursal"), branch);
  await waitFor(() =>
    expect(document.querySelectorAll(".metric strong")[3]).toHaveTextContent(
      "1",
    ),
  );
  await userEvent.click(screen.getByRole("button", { name: "Modo oscuro" }));
  expect(screen.getByRole("button", { name: "Modo claro" })).toBeVisible();
  await userEvent.selectOptions(screen.getByLabelText("Empresa"), branch);
  await waitFor(() =>
    expect(document.querySelectorAll(".metric strong")[3]).toHaveTextContent(
      "—",
    ),
  );
  expect(screen.getByLabelText("Sucursal")).toHaveValue("");
});
it("shell abre navegación, bloquea módulo ajeno y termina sesión local", async () => {
  shellFetch();
  wrapper(<App />);
  await userEvent.click(
    screen.getByRole("button", { name: "Abrir navegación" }),
  );
  expect(document.querySelector(".sidebar")).toHaveClass("open");
  await screen.findByRole("option", { name: "Empresa A" });
  await userEvent.selectOptions(screen.getByLabelText("Empresa"), id);
  await userEvent.click(
    within(screen.getByRole("navigation")).getByRole("link", {
      name: "Clientes",
    }),
  );
  expect(
    screen.getByRole("heading", { name: "Clientes", level: 1 }),
  ).toBeVisible();
  expect(
    screen.queryByRole("link", { name: "Usuarios y roles" }),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));
  expect(
    await screen.findByRole("button", { name: /Entrar a mi espacio/ }),
  ).toBeVisible();
});
it("login muestra error sin perder correo y permite corregir credenciales", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(json({ message: "Credenciales inválidas" }, 401)),
  );
  wrapper(<App />);
  await userEvent.type(
    screen.getByLabelText(/Correo electrónico/),
    "qa@example.test",
  );
  await userEvent.type(screen.getByLabelText(/Contraseña/), "wrong");
  await userEvent.click(
    screen.getByRole("button", { name: /Entrar a mi espacio/ }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Credenciales inválidas",
  );
  expect(screen.getByLabelText(/Correo electrónico/)).toHaveValue(
    "qa@example.test",
  );
});
it("recuperación empresarial valida UUID y conserva versión al reactivar", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((_u, o) =>
      Promise.resolve(
        json({
          id,
          legalName: "Inactiva",
          status: o?.method === "PUT" ? "ACTIVE" : "INACTIVE",
          version: o?.method === "PUT" ? 2 : 1,
        }),
      ),
    ),
  );
  wrapper(<CompanyRecovery />);
  await userEvent.click(
    screen.getByText("Administrar una empresa inactiva por identificador"),
  );
  await userEvent.type(
    screen.getByLabelText("Identificador de empresa"),
    "bad",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Consultar configuración" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("válido");
  await userEvent.clear(screen.getByLabelText("Identificador de empresa"));
  await userEvent.type(screen.getByLabelText("Identificador de empresa"), id);
  await userEvent.click(
    screen.getByRole("button", { name: "Consultar configuración" }),
  );
  await screen.findByRole("heading", { name: "Inactiva" });
  await userEvent.selectOptions(screen.getByLabelText(/Estado/), "ACTIVE");
  await userEvent.click(
    screen.getByRole("button", { name: "Confirmar actualización empresarial" }),
  );
  await waitFor(() => expect(screen.getByLabelText("Versión")).toHaveValue(2));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Configuración actualizada",
  );
});
it("rol operativo sin directorio puede indicar sucursal; un UUID inválido no dispara consulta", async () => {
  const f = vi
    .fn()
    .mockImplementation((url: string) =>
      Promise.resolve(
        json(
          url.endsWith("/me/companies")
            ? [{ id, legalName: "Reportes", permissions: ["report:read"] }]
            : { total: 0, paid: 0, balance: 0, documents: 0 },
        ),
      ),
    );
  vi.stubGlobal("fetch", f);
  session.set({
    accessToken: "synthetic",
    refreshToken: "synthetic-refresh",
    tokenType: "Bearer",
    expiresIn: 600,
  });
  wrapper(<App />);
  await screen.findByRole("option", { name: "Reportes" });
  await userEvent.selectOptions(screen.getByLabelText("Empresa"), id);
  const input = screen.getByLabelText("Sucursal");
  await userEvent.type(input, "invalid");
  await userEvent.tab();
  expect(f.mock.calls.some((c) => c[0].includes("/reports/"))).toBeFalsy();
  await userEvent.clear(input);
  await userEvent.type(input, branch);
  await userEvent.tab();
  await waitFor(() =>
    expect(
      f.mock.calls.some((c) => c[0].includes("branchId=" + branch)),
    ).toBeTruthy(),
  );
  expect(f.mock.calls.some((c) => c[0].includes("/branches"))).toBeFalsy();
});
