import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { SriOperations } from "./SriOperations";

const company = "11111111-1111-4111-8111-111111111111";
const branch = "22222222-2222-4222-8222-222222222222";
const invoiceId = "33333333-3333-4333-8333-333333333333";
const permissions = ["sri:read", "sri:write", "sri:configure"];
const mockInvoice = (overrides: Record<string, unknown> = {}) => ({
  id: invoiceId,
  branchId: branch,
  environment: 1,
  status: "GENERATED",
  accessKey: "1".repeat(49),
  emissionPoint: "001",
  sequence: 1,
  attempts: 0,
  nextAttempt: null,
  ...overrides,
});
const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200 });
function mount({
  perms = permissions,
  currentBranch = branch,
}: {
  perms?: string[];
  currentBranch?: string;
} = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SriOperations
        company={company} branch={currentBranch}
        permissions={perms} initialId={invoiceId}
      />
    </QueryClientProvider>,
  );
}
function mockCalls(configured: boolean, overrides: Record<string, unknown> = {}) {
  let current = mockInvoice(overrides);
  const fetcher = vi.fn(async (url: string, options?: RequestInit): Promise<Response> => {
    if (url.endsWith("/certificate/status")) return json({ configured });
    if (url.endsWith("/attempts?page=0&size=20")) return json([]);
    if (url.endsWith("/processing")) return json({});
    if (url.endsWith("/sign") && options?.method === "POST") {
      current = { ...current, status: "SIGNED" };
      return json(current);
    }
    if (url.endsWith("/invoices/" + invoiceId)) return json(current);
    return json({ message: "unexpected" });
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
afterEach(() => vi.unstubAllGlobals());

it("bloquea firma sin certificado, sin enviar solicitudes externas", async () => {
  const fetcher = mockCalls(false);
  mount();
  expect(await screen.findByText("GENERATED")).toBeVisible();
  expect(screen.getByRole("button", { name: "Firmar XML localmente" })).toBeDisabled();
  expect(screen.getByText(/No existe un certificado configurado/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Consultar autorización SRI" })).toBeDisabled();
  expect(screen.queryByText(/Transmisión controlada al SRI de pruebas/)).not.toBeInTheDocument();
  expect(fetcher.mock.calls.some(([url]) => url.endsWith("/process"))).toBe(false);
});

it("firma localmente exactamente una vez tras cargar certificado sintético y nunca transmite", async () => {
  const fetcher = mockCalls(true);
  mount();
  const button = await screen.findByRole("button", { name: "Firmar XML localmente" });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  expect(await screen.findByText("SIGNED")).toBeVisible();
  expect(fetcher.mock.calls.filter(([url]) => url.endsWith("/sign"))).toHaveLength(1);
  expect(fetcher.mock.calls.filter(([url]) => url.endsWith("/process"))).toHaveLength(0);
  expect(button).toBeDisabled();
});

it("no firma ni consulta una factura de otro ambiente o sucursal", async () => {
  const fetcher = mockCalls(true, { environment: 2 });
  mount();
  expect(await screen.findByText("PRODUCCIÓN (bloqueada)")).toBeVisible();
  expect(screen.getByRole("button", { name: "Firmar XML localmente" })).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent(/no corresponde/);
  expect(fetcher.mock.calls.filter(([url]) => url.endsWith("/sign"))).toHaveLength(0);
});

it("impide firma entre sucursales aunque el token tenga otros permisos", async () => {
  mockCalls(true);
  mount({ currentBranch: "44444444-4444-4444-8444-444444444444" });
  expect(await screen.findByText("GENERATED")).toBeVisible();
  expect(screen.getByRole("button", { name: "Firmar XML localmente" })).toBeDisabled();
});

it("muestra los artefactos autorizados solo cuando el estado es AUTHORIZED", async () => {
  mockCalls(true, { status: "SIGNED" });
  const { unmount } = mount();
  expect(await screen.findByText("SIGNED")).toBeVisible();
  expect(screen.getByRole("button", { name: "RIDE autorizado PDF" })).toBeDisabled();
  unmount();
  mockCalls(true, { status: "AUTHORIZED" });
  mount();
  expect(await screen.findByText("AUTHORIZED")).toBeVisible();
  expect(screen.getByRole("button", { name: "RIDE autorizado PDF" })).toBeEnabled();
  expect(screen.getByRole("button", { name: "Autorización XML" })).toBeEnabled();
});

it("no permite gestionar sin sri:read ni iniciar envíos automáticos", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  mount({ perms: ["sri:write"] });
  expect(screen.getByRole("button", { name: "Abrir factura" })).toBeDisabled();
  expect(screen.getByText(/no permite consultar facturas/)).toBeVisible();
  expect(fetcher).not.toHaveBeenCalled();
});
