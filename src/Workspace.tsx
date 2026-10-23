import { ReferenceContext } from "./References";
import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { request, ApiError, session } from "./api/client";
import { paths, resolve, label, money, today, type Schema } from "./model";
import { allowed, type Module, type Action } from "./modules";
import { SchemaForm } from "./Form";
import { SriOperations } from "./SriOperations";
export function ErrorBox({ error }: { error: unknown }) {
  return (
    <div className="error" role="alert">
      {error instanceof Error ? error.message : "Error inesperado"}
      {error instanceof ApiError && error.status === 409 && (
        <p>
          Consulta la versión y el estado actuales. Si la respuesta se perdió,
          reintenta sin cambiar los datos.
        </p>
      )}
    </div>
  );
}
export function Results({
  data,
  onSelect,
}: {
  data: any;
  onSelect?: (row: any) => void;
}) {
  const rows = Array.isArray(data)
    ? data
    : Array.isArray(data?.content)
      ? data.content
      : data
        ? [data]
        : [];
  if (!rows.length)
    return (
      <div className="empty">
        <span>◎</span>
        <h3>No hay registros</h3>
        <p>Prueba otros filtros o crea el primer registro.</p>
      </div>
    );
  const columns = Array.from(
    new Set(rows.flatMap((r: any) => Object.keys(r || {}))),
  ).filter(
    (k) => !["companyId", "requestId"].includes(k as string),
  ) as string[];
  const display = (k: string, v: any): string =>
    v == null
      ? "—"
      : typeof v === "boolean"
        ? v
          ? "Sí"
          : "No"
        : typeof v === "number" &&
            [
              "total",
              "net",
              "tax",
              "paid",
              "balance",
              "price",
              "unitPrice",
              "unitCost",
              "averageCost",
              "value",
              "amount",
            ].includes(k)
          ? money(v)
          : typeof v === "object"
            ? JSON.stringify(v)
            : String(v);
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {onSelect && <th>Acciones</th>}
            {columns.map((k) => (
              <th key={k}>{label(k)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r: any, i: number) => (
            <tr key={r.id || i}>
              {onSelect && (
                <td>
                  <button onClick={() => onSelect(r)}>Seleccionar</button>
                </td>
              )}
              {columns.map((k) => (
                <td key={k}>
                  <span className={k === "status" ? "badge" : ""}>
                    {display(k, r[k])}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Workspace({
  module,
  company,
  branch,
  permissions,
}: {
  module: Module;
  company: string;
  branch: string;
  permissions: string[];
}) {
  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState<Record<string, unknown>>({});
  const [query, setQuery] = useState<{ url: string; page: number } | null>(
    null,
  );
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<{
    url: string;
    body: Record<string, unknown>;
    context: Record<string, unknown>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [formEpoch, setFormEpoch] = useState(0);
  const [saved, setSaved] = useState<unknown>();
  const lock = useRef(false);
  const intent = useRef<{ fingerprint: string; id: string } | null>(null);
  const qc = useQueryClient();
  const action = module.actions[index];
  const op = paths[action.path][action.method];
  const params =
    op.parameters?.filter(
      (p) => p.in !== "header" && !["company", "companyId"].includes(p.name),
    ) || [];
  const content = op.requestBody?.content;
  const raw = content?.["application/json"]?.schema;
  const bodySchema = raw ? resolve(raw) : { type: "object", properties: {} };
  const multipart = !!content?.["multipart/form-data"];
  const formSchema: Schema = {
    type: "object",
    properties: {
      ...Object.fromEntries(
        params
          .filter((p) => !["page", "size", "branchId"].includes(p.name) &&
            !(module.id === "sri" && op.operationId === "config" && p.name === "branch"))
          .map((p) => [p.name, p.schema]),
      ),
      ...Object.fromEntries(
        Object.entries(bodySchema.properties || {}).filter(
          ([key]) => !["companyId", "branchId"].includes(key),
        ),
      ),
    },
    required: [
      ...params
        .filter(
          (p) => p.required && !["page", "size", "branchId"].includes(p.name) &&
            !(module.id === "sri" && op.operationId === "config" && p.name === "branch"),
        )
        .map((p) => p.name),
      ...(bodySchema.required || []).filter(
        (k) => !["requestId", "companyId", "branchId"].includes(k),
      ),
    ],
  };
  const defaults: Record<string, unknown> = {
    active: true,
    status: "ACTIVE",
    version: 0,
    countryCode: "EC",
    documentDate: today(),
    from: today().slice(0, 8) + "01",
    to: today(),
    kind: permissions.includes("commercial:read") ? "SALE" : "PURCHASE",
    environment: 1,
    ...selection,
    ...(Array.isArray(selection.taxes)
      ? { taxRateIds: selection.taxes.map((t: any) => t.id) }
      : {}),
    companyId: company,
    branchId: branch,
  };
  const result = useQuery({
    queryKey: ["operation", company, branch, query?.url],
    queryFn: ({ signal }) => request(query!.url, { signal }),
    enabled: !!query,
    retry: false,
  });
  if (op.operationId === "createBranch" && formSchema.properties?.code) {
    formSchema.properties.code = {
      ...formSchema.properties.code,
      title: "Código de establecimiento SRI",
      description:
        "Tres dígitos, por ejemplo 001. Conserva los ceros iniciales. No existe un código interno separado en el backend.",
      inputMode: "numeric",
      maxLength: 3,
    };
  }
  function prepare(v: Record<string, unknown>) {
    if (lock.current || busy || pending) return;
    setError(undefined);
    setNotice("");
    if (
      (action.path.includes("/companies/{") && !company) ||
      (bodySchema.properties?.branchId && !branch)
    ) {
      setError(
        new Error(
          "Selecciona la empresa y, para esta operación, la sucursal correspondiente.",
        ),
      );
      return;
    }
    const effectiveKind = String(
      v.kind ||
        selection.kind ||
        (permissions.includes("commercial:write") ||
        permissions.includes("commercial:read")
          ? "SALE"
          : "PURCHASE"),
    );
    if (!allowed(action, permissions, effectiveKind)) {
      setError(new Error("No tienes permiso para esta operación."));
      return;
    }
    if (module.id === "sri" && (op.operationId === "issue" || op.operationId === "config") &&
        Number(v.environment) !== 1) {
      setError(new Error("Solo se permite configurar o emitir en ambiente SRI de pruebas (1). Producción está bloqueada."));
      return;
    }
    let url = action.path
      .replace("{company}", encodeURIComponent(company))
      .replace("{companyId}", encodeURIComponent(company));
    const search = new URLSearchParams();
    for (const p of params) {
      const value =
        p.name === "branchId" ||
        (module.id === "sri" && op.operationId === "config" && p.name === "branch")
          ? branch
          : p.name === "page"
            ? 0
            : p.name === "size"
              ? 20
              : v[p.name];
      if (p.required && (value === "" || value == null)) {
        setError(new Error("Selecciona " + label(p.name) + "."));
        return;
      }
      if (p.in === "path")
        url = url.replace(
          "{" + p.name + "}",
          encodeURIComponent(String(value)),
        );
      else if (value !== undefined && value !== "")
        search.set(p.name, String(value));
    }
    if (url.includes("{")) {
      setError(new Error("Completa los identificadores requeridos."));
      return;
    }
    if (search.size) url += "?" + search;
    if (action.method === "get") {
      if (url.includes("/artifacts/") || url.endsWith("/ride")) {
        void download(url);
        return;
      }
      setQuery({ url, page: 0 });
      return;
    }
    const body = Object.fromEntries(
      Object.keys(bodySchema.properties || {})
        .filter((k) => k !== "requestId" && v[k] !== undefined)
        .map((k) => [k, v[k]]),
    );
    if (bodySchema.properties?.companyId) body.companyId = company;
    if (bodySchema.properties?.branchId) body.branchId = branch;
    if (bodySchema.properties?.requestId) {
      const fingerprint = JSON.stringify({ url, body });
      if (intent.current?.fingerprint !== fingerprint)
        intent.current = { fingerprint, id: crypto.randomUUID() };
      body.requestId = intent.current.id;
    }
    setPending({
      url,
      body,
      context: Object.fromEntries(
        params.filter((p) => p.in === "path").map((p) => [p.name, v[p.name]]),
      ),
    });
  }
  async function download(url: string) {
    setBusy(true);
    try {
      const blob = await request<Blob>(url, {}, "blob");
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = url.endsWith("/ride")
        ? "comprobante.html"
        : "comprobante.xml";
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      setNotice("Archivo descargado.");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function execute() {
    if (!pending || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const data = await request(pending.url, {
        method: action.method.toUpperCase(),
        ...(raw ? { body: JSON.stringify(pending.body) } : {}),
      });
      setNotice("Operación completada correctamente.");
      setSaved(data);
      if (action.method === "post") {
        setSelection(pending.context);
        setFormEpoch((n) => n + 1);
      } else if (data && typeof data === "object") {
        setSelection({ ...selection, ...(data as Record<string, unknown>) });
      }
      const listing = paths[action.path]?.get;
      if (listing && action.method === "post") {
        const u = new URL(pending.url, "http://local");
        let complete = true;
        for (const p of listing.parameters || []) {
          if (p.in !== "query") continue;
          const value =
            p.name === "branchId"
              ? branch
              : p.name === "page"
                ? 0
                : p.name === "size"
                  ? 20
                  : pending.body[p.name];
          if (value != null) u.searchParams.set(p.name, String(value));
          else if (p.required) complete = false;
        }
        if (complete) setQuery({ url: u.pathname + u.search, page: 0 });
      }
      setPending(null);
      intent.current = null;
      await qc.invalidateQueries();
      if (
        action.path === "/api/v1/me/password" ||
        (action.path === "/api/v1/me/sessions" && action.method === "delete")
      )
        session.set(null);
    } catch (e) {
      setError(e);
      setPending(null);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const accessible = (a: Action) =>
    allowed(a, permissions) ||
    (a.path.includes("/documents") && allowed(a, permissions, "PURCHASE"));
  return (
    <ReferenceContext.Provider value={{ company, branch, permissions }}>
      <header className="page-title">
        <div>
          <span className="eyebrow">{module.group}</span>
          <h1>{module.title}</h1>
          <p>{module.description}</p>
        </div>
        <span className="badge">Datos del backend</span>
      </header>
      <div className="operation-tabs">
        {module.actions.map(
          (a, i) =>
            accessible(a) && (
              <button
                key={i}
                disabled={busy}
                className={index === i ? "selected" : ""}
                onClick={() => {
                  if (busy) return;
                  setSaved(undefined);
                  setIndex(i);
                  if (
                    [
                      "createCompany",
                      "create",
                      "create_1",
                      "create_2",
                      "create_3",
                      "create_4",
                      "create_5",
                      "create_6",
                      "createBranch",
                      "createLookup",
                      "tax",
                      "method",
                      "issue",
                      "invite",
                    ].includes(paths[a.path][a.method].operationId)
                  )
                    setSelection({});
                  setQuery(null);
                  setError(undefined);
                  setNotice("");
                }}
              >
                {a.title}
              </button>
            ),
        )}
      </div>
      {module.id === "sri" && (
        <div className="info">
          Ambiente 1: pruebas · Ambiente 2: producción. Solo AUTHORIZED
          significa autorización. GENERATED, SIGNED y RECEIVED no son
          autorización. La homologación SRI está pendiente en el backend.
        </div>
      )}
      <section className="panel">
        <h2>{action.title}</h2>
        {!accessible(action) ? (
          <p>No tienes permiso para esta operación.</p>
        ) : multipart ? (
          <Certificate key={company} path={action.path.replace("{company}", company)} />
        ) : module.id === "sri" && op.operationId === "process" ? (
          <SriOperations key={company} company={company} branch={branch} permissions={permissions}
            initialId={typeof selection.id === "string" ? selection.id : undefined} />
        ) : (
          <SchemaForm
            key={index + ":" + formEpoch + JSON.stringify(selection)}
            schema={formSchema}
            defaults={defaults}
            onSubmit={prepare}
            busy={busy}
            submit={action.method === "get" ? "Consultar" : "Revisar operación"}
          />
        )}
        <p className="hint">
          Para editar, consulta y selecciona el registro: se conserva su
          versión. Los identificadores se obtienen de los listados
          correspondientes.
        </p>
      </section>
      {error != null && <ErrorBox error={error} />}
      <div role="status" className={notice ? "success" : ""}>
        {notice}
      </div>
      {saved != null && !query && (
        <section className="panel" aria-label="Registro actualizado">
          <Results data={saved} />
        </section>
      )}
      {query && (
        <section className="panel results">
          {result.isFetching ? (
            <p role="status">Cargando datos…</p>
          ) : result.isError ? (
            <>
              <ErrorBox error={result.error} />
              <button onClick={() => void result.refetch()}>Reintentar</button>
            </>
          ) : (
            <Results
              data={result.data}
              onSelect={(row) => {
                setSelection({
                  ...row,
                  user: row.id,
                  customer: row.id,
                  document: row.id,
                  warehouse: row.id,
                  product: row.id,
                  branch: row.id,
                });
                setNotice("Registro seleccionado para detalle o edición.");
              }}
            />
          )}
          {params.some((p) => p.name === "page") && (
            <div className="pagination">
              <button
                disabled={!query.page}
                onClick={() => {
                  const u = new URL(query.url, "http://local");
                  u.searchParams.set("page", String(query.page - 1));
                  setQuery({
                    url: u.pathname + u.search,
                    page: query.page - 1,
                  });
                }}
              >
                Anterior
              </button>
              <span>Página {query.page + 1}</span>
              <button
                disabled={
                  result.isFetching ||
                  !result.data ||
                  (Array.isArray(result.data)
                    ? result.data.length < 20
                    : (result.data as any).content?.length < 20)
                }
                onClick={() => {
                  const u = new URL(query.url, "http://local");
                  u.searchParams.set("page", String(query.page + 1));
                  setQuery({
                    url: u.pathname + u.search,
                    page: query.page + 1,
                  });
                }}
              >
                Siguiente
              </button>
            </div>
          )}
        </section>
      )}
      <Dialog.Root
        open={!!pending}
        onOpenChange={(open) => {
          if (!open && !busy) setPending(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog">
            <Dialog.Title>Confirmar: {action.title}</Dialog.Title>
            <Dialog.Description>
              Esta operación se aplicará a la empresa seleccionada. Revisa los
              datos antes de continuar.
            </Dialog.Description>
            <dl>
              {Object.entries(pending?.body || {})
                .filter(([k]) => k !== "requestId" && !/password/i.test(k))
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{label(k)}</dt>
                    <dd>
                      {typeof v === "object" ? JSON.stringify(v) : String(v)}
                    </dd>
                  </div>
                ))}
            </dl>
            <div className="toolbar">
              <button disabled={busy} onClick={() => setPending(null)}>
                Volver
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => void execute()}
              >
                {busy ? "Procesando…" : "Confirmar operación"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </ReferenceContext.Provider>
  );
}
export function Certificate({ path }: { path: string }) {
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const uploadLock = useRef(false);
  const status = useQuery({
    queryKey: ["sri-certificate-status", path],
    queryFn: ({ signal }) =>
      request<{ configured: boolean }>(path + "/status", { signal }),
    enabled: !!path && !path.includes("{"),
    retry: false,
  });
  const configured = status.data?.configured === true;
  return (
    <div>
      <p className="hint">
        Cada empresa carga su archivo .p12 y contraseña solo una vez.
        El backend los almacena cifrados para firmar futuras facturas.
        El certificado no se almacena en el navegador.
      </p>
      {status.isPending ? (
        <p role="status">Comprobando certificado de la empresa…</p>
      ) : status.isError ? (
        <>
          <ErrorBox error={status.error} />
          <p>No se puede subir ni reemplazar un certificado sin verificar antes su estado.</p>
          <button type="button" onClick={() => void status.refetch()}>
            Volver a comprobar
          </button>
        </>
      ) : (
        <p role="status">
          {configured
            ? "Certificado configurado para esta empresa. Las siguientes facturas reutilizarán la firma guardada."
            : "Esta empresa todavía no tiene un certificado configurado."}
        </p>
      )}
      {configured && (
        <label className="field">
          <input
            type="checkbox"
            checked={replaceExisting}
            disabled={busy}
            onChange={(e) => setReplaceExisting(e.target.checked)}
          />
          Sustituir el certificado existente (solo si hubo renovación o cambio autorizado)
        </label>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (uploadLock.current || status.isPending || status.isError) return;
          setError(undefined);
          setDone(false);
          if (configured && !replaceExisting) {
            setError(new Error("Confirma que deseas sustituir el certificado existente."));
            return;
          }
          const form = e.currentTarget;
          const file = (form.querySelector('input[name="file"]') as HTMLInputElement | null)
            ?.files?.[0];
          if (!file || !file.size || file.size > 1_000_000 ||
            !/\.(p12|pfx)$/i.test(file.name)) {
            setError(new Error("Selecciona un archivo .p12 o .pfx de máximo 1 MB."));
            return;
          }
          const loopback = location.protocol === "http:" &&
            ["localhost", "127.0.0.1"].includes(location.hostname);
          if (location.protocol !== "https:" && !loopback) {
            setError(new Error("La carga requiere HTTPS, excepto en localhost."));
            return;
          }
          const data = new FormData(form);
          data.set("file", file, file.name);
          uploadLock.current = true;
          setBusy(true);
          try {
            await request(path, { method: "PUT", body: data });
            form.reset();
            setDone(true);
            setReplaceExisting(false);
            await status.refetch();
          } catch (err) {
            setError(err);
          } finally {
            uploadLock.current = false;
            setBusy(false);
          }
        }}
      >
        <label className="field">
          Certificado PKCS12 (.p12 o .pfx)
          <input type="file" name="file" accept=".p12,.pfx" required
            disabled={busy || status.isPending || status.isError || (configured && !replaceExisting)} />
        </label>
        <label className="field">
          Contraseña del certificado
          <input type="password" name="password" required maxLength={256}
            autoComplete="off" disabled={busy || status.isPending || status.isError || (configured && !replaceExisting)} />
        </label>
        <button className="primary" disabled={busy || status.isPending || status.isError || (configured && !replaceExisting)}>
          {busy ? "Protegiendo certificado…" : configured ? "Reemplazar certificado" : "Guardar certificado cifrado"}
        </button>
        {error != null && <ErrorBox error={error} />}
        <p role="status">{done ? "Certificado guardado por el backend. No necesitas subirlo para las próximas facturas." : ""}</p>
      </form>
    </div>
  );
}
