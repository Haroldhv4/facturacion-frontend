import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { it, expect, vi, afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { Workspace, Results } from "./Workspace";
import { modules } from "./modules";
const company = "11111111-1111-4111-8111-111111111111";
afterEach(() => vi.unstubAllGlobals());
function renderModule(id: string, permissions: string[], branch = "") {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <Workspace
        module={modules.find((m) => m.id === id)!}
        company={company}
        branch={branch}
        permissions={permissions}
      />
    </QueryClientProvider>,
  );
}
it("no consulta ni expone formularios con permiso ausente", () => {
  const f = vi.fn();
  vi.stubGlobal("fetch", f);
  renderModule("customers", []);
  expect(
    screen.getByText("No tienes permiso para esta operación."),
  ).toBeVisible();
  expect(f).not.toHaveBeenCalled();
});
it("consulta clientes y selecciona la versión para editar", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          content: [
            { id: company, legalName: "QA", version: 3, status: "ACTIVE" },
          ],
          totalElements: 1,
        }),
        { status: 200 },
      ),
    ),
  );
  renderModule("customers", ["customer:read", "customer:write"]);
  await userEvent.click(screen.getByRole("button", { name: "Consultar" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "Seleccionar" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Editar cliente" }));
  expect(screen.getByLabelText("Versión")).toHaveValue(3);
  expect(screen.getByLabelText(/Razón social/)).toHaveValue("QA");
});
it("rechaza consultar documentos sin seleccionar sucursal", async () => {
  const f = vi.fn();
  vi.stubGlobal("fetch", f);
  renderModule("documents", ["commercial:read"]);
  await userEvent.click(screen.getByRole("button", { name: "Consultar" }));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Selecciona Sucursal"),
  );
  expect(f).not.toHaveBeenCalled();
});
it("renderiza contenido recibido como texto sin ejecutar HTML", () => {
  render(<Results data={[{ name: "<img src=x onerror=alert(1)>" }]} />);
  expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  expect(document.querySelector("img")).toBeNull();
});

it("exige perfil fiscal explícito y rechaza configuraciones en producción desde UI", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  const branch = "22222222-2222-4222-8222-222222222222";
  renderModule("sri", ["sri:read", "sri:configure"], branch);
  await userEvent.click(screen.getByRole("button", { name: "Configurar emisión" }));
  expect(screen.queryByLabelText("Sucursal", { exact: true })).not.toBeInTheDocument();
  expect(screen.getByLabelText(/Perfil tributario del emisor/)).toBeVisible();
  await userEvent.clear(screen.getByLabelText(/Ambiente SRI/));
  await userEvent.type(screen.getByLabelText(/Ambiente SRI/), "2");
  await userEvent.type(screen.getByLabelText(/Punto de emisión/), "001");
  await userEvent.type(screen.getByLabelText(/Dirección matriz/), "Av. Sintética 123");
  await userEvent.type(screen.getByLabelText(/Dirección sucursal/), "Av. Sintética 123");
  await userEvent.type(screen.getByLabelText(/RUC del proveedor de software/), "1799999999001");
  await userEvent.selectOptions(
    screen.getByLabelText(/Perfil tributario del emisor/),
    "GENERAL_NON_SPECIAL_NON_WITHHOLDING",
  );
  fireEvent.change(screen.getByLabelText(/Perfil fiscal verificado desde/), { target: { value: "2026-10-19" } });
  await userEvent.click(screen.getByRole("button", { name: "Revisar operación" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/Producción está bloqueada/);
  expect(fetcher).not.toHaveBeenCalled();
});
