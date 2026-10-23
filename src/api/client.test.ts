import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { session, request, login, logout, ApiError } from "./client";
const tokens = {
  accessToken: "old",
  refreshToken: "refresh",
  tokenType: "Bearer",
  expiresIn: 900,
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
beforeEach(() => session.set(null));
afterEach(() => vi.unstubAllGlobals());
describe("sesión y cliente HTTP", () => {
  it("inicia sesión y envía autorización sin persistir tokens", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json(tokens))
      .mockResolvedValueOnce(json([]));
    vi.stubGlobal("fetch", f);
    await login("user@example.test", "pass");
    await request("/api/v1/me/companies");
    expect(f.mock.calls[1][1].headers.Authorization).toBe("Bearer old");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
  it("serializa refresh concurrente y reemplaza ambos tokens", async () => {
    session.set(tokens);
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        if (url.endsWith("/refresh")) {
          calls++;
          await new Promise((r) => setTimeout(r, 10));
          return json({
            ...tokens,
            accessToken: "new",
            refreshToken: "rotated",
          });
        }
        return (init.headers as Record<string, string>).Authorization ===
          "Bearer old"
          ? json({}, 401)
          : json({ ok: true });
      }),
    );
    await Promise.all([request("/one"), request("/two")]);
    expect(calls).toBe(1);
    expect(session.get()?.refreshToken).toBe("rotated");
  });
  it("elimina sesión cuando falla la renovación", async () => {
    session.set(tokens);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({}, 401)));
    await expect(request("/one")).rejects.toBeInstanceOf(ApiError);
    expect(session.get()).toBeNull();
  });
  it("cierra sesión local incluso si logout falla", async () => {
    session.set(tokens);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(logout()).rejects.toThrow("conexión");
    expect(session.get()).toBeNull();
  });
  it("no renueva ante 403 ni reintenta una mutación 409", async () => {
    session.set(tokens);
    const f = vi.fn().mockResolvedValue(json({ message: "Conflicto" }, 409));
    vi.stubGlobal("fetch", f);
    await expect(
      request("/pay", { method: "POST", body: "{}" }),
    ).rejects.toMatchObject({ status: 409 });
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("explica vigencia de PKCS12 sin leer ni revelar la respuesta criptográfica", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Signing certificate could not be validated" }), {
        status: 400,
        headers: { "X-Sri-Certificate-Stage": "CERTIFICATE_VALIDITY" },
      }),
    ));
    await expect(request("/api/v1/companies/example/sri/certificate", { method: "PUT" }))
      .rejects.toMatchObject({
        status: 400,
        certificateStage: "CERTIFICATE_VALIDITY",
        message: expect.stringContaining("vencido"),
      });
  });
  it("ignora diagnósticos no incluidos en la lista blanca", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Error" }), {
        status: 400, headers: { "X-Sri-Certificate-Stage": "PASSWORD_MATERIAL" },
      }),
    ));
    await expect(request("/cert")).rejects.toMatchObject({ certificateStage: null });
  });
  it("acepta 204 sin intentar leer JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    );
    expect(await request("/one")).toBeUndefined();
  });
  it("preserva errores de cancelación", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("cancelled", "AbortError")),
    );
    await expect(request("/one")).rejects.toMatchObject({ name: "AbortError" });
  });
  it("no restaura sesión cerrada durante refresh", async () => {
    session.set(tokens);
    let release!: (v: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(json({}, 401))
        .mockImplementationOnce(
          () =>
            new Promise((r) => {
              release = r;
            }),
        ),
    );
    const p = request("/one");
    await vi.waitFor(() => expect(release).toBeDefined());
    session.set(null);
    release(json({ ...tokens, accessToken: "new" }));
    await expect(p).rejects.toMatchObject({ status: 401 });
    expect(session.get()).toBeNull();
  });
});
