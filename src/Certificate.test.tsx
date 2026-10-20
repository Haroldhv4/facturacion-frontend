import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { Certificate } from "./Workspace";
import { modules } from "./modules";

const path = "/api/v1/companies/11111111-1111-4111-8111-111111111111/sri/certificate";
function mount() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Certificate path={path} />
    </QueryClientProvider>,
  );
}
afterEach(() => vi.unstubAllGlobals());

it("el permiso de cargar o configurar firma requiere sri:configure", () => {
  const sri = modules.find((m) => m.id === "sri")!;
  expect(sri.actions.find((a) => a.title === "Cargar certificado")?.permission).toBe("sri:configure");
  expect(sri.actions.find((a) => a.title === "Configurar emisión")?.permission).toBe("sri:configure");
});

it("carga un PKCS12 una sola vez desde localhost y luego muestra configurado", async () => {
  vi.stubGlobal("location", { protocol: "http:", hostname: "localhost" });
  let configured = false;
  const fetcher = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
    if (url.endsWith("/status")) return Promise.resolve(new Response(JSON.stringify({ configured }), { status: 200 }));
    if (options?.method === "PUT") { configured = true; return Promise.resolve(new Response(null, { status: 204 })); }
    throw new Error("Unexpected request");
  });
  vi.stubGlobal("fetch", fetcher);
  mount();
  expect(await screen.findByText(/todavía no tiene un certificado/)).toBeVisible();
  const file = new File([new Uint8Array([1, 2, 3])], "firma.p12", { type: "application/x-pkcs12" });
  await userEvent.upload(screen.getByLabelText(/Certificado PKCS12/), file);
  await userEvent.type(screen.getByLabelText("Contraseña del certificado"), "clave-local-unica");
  const form = screen.getByRole("button", { name: "Guardar certificado cifrado" }).closest("form");
  expect(form).not.toBeNull();
  fireEvent.submit(form!);
  await waitFor(() => expect(screen.getByText(/Certificado configurado para esta empresa/)).toBeVisible());
  expect(fetcher.mock.calls.filter((call) => call[1]?.method === "PUT")).toHaveLength(1);
  const payload = fetcher.mock.calls.find((call) => call[1]?.method === "PUT")?.[1]?.body;
  expect(payload).toBeInstanceOf(FormData);
  expect((payload as FormData).get("password")).toBe("clave-local-unica");
  expect(screen.getByRole("button", { name: "Reemplazar certificado" })).toBeDisabled();
});

it("un certificado ya cargado exige confirmación antes de reemplazarlo", async () => {
  vi.stubGlobal("location", { protocol: "http:", hostname: "localhost" });
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ configured: true }), { status: 200 }));
  vi.stubGlobal("fetch", fetcher);
  mount();
  const button = await screen.findByRole("button", { name: "Reemplazar certificado" });
  expect(button).toBeDisabled();
  await userEvent.click(screen.getByRole("checkbox", { name: /Sustituir el certificado/ }));
  expect(button).toBeEnabled();
  expect(fetcher.mock.calls.filter((call) => call[1]?.method === "PUT")).toHaveLength(0);
});

it("si no se conoce el estado del certificado, bloquea carga y reemplazo", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ message: "Estado no disponible" }), { status: 503 }),
  ));
  mount();
  expect(await screen.findByRole("alert")).toHaveTextContent("Estado no disponible");
  expect(screen.getByRole("button", { name: "Guardar certificado cifrado" })).toBeDisabled();
});
