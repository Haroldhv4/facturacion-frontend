import type { components } from "./generated";
export type Tokens = Required<components["schemas"]["Tokens"]>;
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
    public certificateStage: string | null = null,
  ) {
    super(message);
  }
}
let tokens: Tokens | null = null;
let generation = 0;
let refreshing: Promise<void> | null = null;
const listeners = new Set<() => void>();
export const session = {
  get: () => tokens,
  subscribe: (f: () => void) => {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  },
  set: (t: Tokens | null) => {
    generation++;
    tokens = t;
    listeners.forEach((f) => f());
  },
};
const base = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(
  /\/$/,
  "",
);
if (
  !/^https:\/\//.test(base) &&
  !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)
)
  throw new Error("La API requiere HTTPS fuera de localhost.");
async function decode(r: Response) {
  if (r.ok) return;
  let data;
  try {
    data = await r.json();
  } catch {
    data = {};
  }
  const candidate = r.headers.get("X-Sri-Certificate-Stage");
  const stages = [
    "PKCS12_OPEN", "SIGNING_KEY", "CERTIFICATE_VALIDITY",
    "CERTIFICATE_CHAIN", "KEY_ALGORITHM", "XML_SIGNATURE", "SIGNATURE_SELF_CHECK",
  ];
  const certificateStage = candidate && stages.includes(candidate) ? candidate : null;
  throw new ApiError(
    r.status,
    certificateStage === "CERTIFICATE_VALIDITY"
      ? "El certificado electrónico está vencido o fuera de su período de vigencia. Comprueba las fechas en tu equipo y renueva la firma si corresponde."
      : data.message ||
      (
        {
          401: "La sesión expiró. Inicia sesión.",
          403: "No tienes permiso para esta operación.",
          409: "Conflicto: actualiza los datos antes de continuar.",
        } as Record<number, string>
      )[r.status] ||
      "No se pudo completar la solicitud.",
    data.fieldErrors || {},
    certificateStage,
  );
}
async function refresh() {
  if (!refreshing) {
    const current = tokens;
    const epoch = generation;
    refreshing = (async () => {
      try {
        if (!current) throw new ApiError(401, "Inicia sesión.");
        const r = await fetch(base + "/api/v1/auth/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
          cache: "no-store",
        });
        await decode(r);
        const next = await r.json();
        if (generation === epoch) {
          tokens = next;
          listeners.forEach((f) => f());
        }
      } catch (e) {
        if (generation === epoch) session.set(null);
        throw e;
      } finally {
        refreshing = null;
      }
    })();
  }
  await refreshing;
}
export async function request<T = unknown>(
  path: string,
  options: RequestInit = {},
  format: "json" | "blob" = "json",
): Promise<T> {
  const epoch = generation;
  const original = tokens?.accessToken;
  const send = () =>
    fetch(base + path, {
      ...options,
      cache: "no-store",
      headers: {
        ...(options.body && !(options.body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...(tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
        ...options.headers,
      },
    });
  let r: Response;
  try {
    r = await send();
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(
      0,
      "No hay conexión. Verifica la red y reintenta la misma operación.",
    );
  }
  if (generation !== epoch)
    throw new ApiError(
      401,
      "La sesión cambió. Inicia la operación nuevamente.",
    );
  if (r.status === 401 && original && !path.startsWith("/api/v1/auth/")) {
    if (tokens?.accessToken === original) await refresh();
    if (!tokens || generation !== epoch)
      throw new ApiError(401, "Inicia sesión.");
    r = await send();
    if (generation !== epoch) throw new ApiError(401, "La sesión cambió.");
    if (r.status === 401) session.set(null);
  }
  await decode(r);
  if (r.status === 204) return undefined as T;
  return (format === "blob" ? r.blob() : r.json()) as Promise<T>;
}
export async function login(email: string, password: string) {
  session.set(
    await request<Tokens>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  );
}
export async function logout() {
  try {
    await request("/api/v1/auth/logout", { method: "POST" });
  } finally {
    session.set(null);
  }
}
