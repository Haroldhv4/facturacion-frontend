import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "./api/client";

type Invoice = {
  id: string;
  branchId: string;
  environment: number;
  status: string;
  accessKey: string;
  emissionPoint: string;
  sequence: number;
  attempts: number;
  nextAttempt?: string | null;
};
type CertificateStatus = { configured: boolean };
type Processing = {
  initiatedAt?: string | null;
  authorizationNumber?: string | null;
  authorizedAt?: string | null;
};
type SriAttempt = {
  id: number;
  phase: string;
  outcome: string;
  occurredAt: string;
  messageCodes: string[];
  responseReadable: boolean;
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const canQuerySRI = import.meta.env.VITE_ENABLE_SRI_TEST_NETWORK === "true";
const canSubmitSRI = canQuerySRI && import.meta.env.VITE_ENABLE_SRI_TEST_SUBMIT === "true";
const terminal = ["AUTHORIZED", "REJECTED"];
function ErrorBox({ error }: { error: unknown }) {
  return <div role="alert" className="error">{error instanceof Error ? error.message : "Error inesperado"}</div>;
}

export function SriOperations({
  company,
  branch,
  permissions,
  initialId,
}: {
  company: string;
  branch: string;
  permissions: string[];
  initialId?: string;
}) {
  const [draft, setDraft] = useState(initialId || "");
  const [invoiceId, setInvoiceId] = useState(initialId || "");
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [authorization, setAuthorization] = useState("");
  const lock = useRef(false);
  const qc = useQueryClient();
  const read = permissions.includes("sri:read");
  const write = permissions.includes("sri:write");
  const active = !!company && uuid.test(invoiceId) && read;
  const base = `/api/v1/companies/${encodeURIComponent(company)}/sri`;
  const path = `${base}/invoices/${encodeURIComponent(invoiceId)}`;

  const invoice = useQuery({
    queryKey: ["sri-console-invoice", company, invoiceId],
    queryFn: ({ signal }) => request<Invoice>(path, { signal }),
    enabled: active,
    retry: false,
  });
  const certificate = useQuery({
    queryKey: ["sri-console-certificate", company],
    queryFn: ({ signal }) => request<CertificateStatus>(base + "/certificate/status", { signal }),
    enabled: active && permissions.includes("sri:configure"),
    retry: false,
  });
  const processing = useQuery({
    queryKey: ["sri-console-processing", company, invoiceId],
    queryFn: ({ signal }) => request<Processing>(path + "/processing", { signal }),
    enabled: active && !!invoice.data,
    retry: false,
  });
  const attempts = useQuery({
    queryKey: ["sri-console-attempts", company, invoiceId],
    queryFn: ({ signal }) =>
      request<SriAttempt[]>(path + "/attempts?page=0&size=20", { signal }),
    enabled: active && !!invoice.data,
    retry: false,
  });

  const record = invoice.data;
  const validContext = !!record && record.environment === 1 &&
    (!branch || record.branchId === branch);
  const signed = !!record && ["SIGNED", "RECEIVED", "RETRY_PENDING", "AUTHORIZED", "REJECTED"].includes(record.status);
  const certificateReady = permissions.includes("sri:configure")
    ? certificate.data?.configured === true
    : true; // Only backend decides if the operator's company's cert is usable.
  const signReady = write && validContext && record?.status === "GENERATED" &&
    certificateReady && !certificate.isError;
  const queryReady = write && validContext && signed && canQuerySRI &&
    !terminal.includes(record?.status || "");
  const submitReady = write && validContext && record?.status === "SIGNED" &&
    record.attempts === 0 && canSubmitSRI &&
    authorization === `EMITIR PRUEBAS ${record.accessKey}` && verified;

  function chooseInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice("");
    if (!uuid.test(draft)) {
      setError(new Error("Escribe el identificador UUID válido de una factura existente."));
      return;
    }
    setInvoiceId(draft);
    setVerified(false);
    setAuthorization("");
  }

  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["sri-console-invoice", company, invoiceId] }),
      qc.invalidateQueries({ queryKey: ["sri-console-processing", company, invoiceId] }),
      qc.invalidateQueries({ queryKey: ["sri-console-attempts", company, invoiceId] }),
    ]);
  }

  async function mutate(kind: "sign" | "query" | "submit") {
    if (lock.current || !record || !validContext) return;
    if (kind === "sign" && !signReady) return;
    if (kind === "query" && !queryReady) return;
    if (kind === "submit" && !submitReady) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const suffix = kind === "sign" ? "/sign" :
        kind === "query" ? "/authorization-query" : "/process";
      const result = await request<Invoice>(path + suffix, { method: "POST" });
      setNotice(kind === "sign"
        ? "Firma local solicitada. Revisa el estado y el XML antes de transmitir."
        : kind === "query"
          ? "Consulta de autorización finalizada. RECIBIDA no significa AUTORIZADA."
          : "Procesamiento de pruebas solicitado; comprueba el estado oficial de la factura."
      );
      setVerified(false);
      setAuthorization("");
      await refresh();
      if (result.status === "AUTHORIZED") setNotice("Comprobante autorizado por el SRI de pruebas.");
    } catch (e) {
      setError(e);
      await refresh();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function download(kind: "GENERATED" | "SIGNED" | "AUTHORIZATION" | "RIDE") {
    if (lock.current || !record || !validContext || !read) return;
    if (kind === "SIGNED" && !signed) return;
    if ((kind === "AUTHORIZATION" || kind === "RIDE") && record.status !== "AUTHORIZED") return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const uri = kind === "RIDE" ? path + "/ride.pdf" : path + "/artifacts/" + kind;
      const blob = await request<Blob>(uri, {}, "blob");
      const objectUrl = URL.createObjectURL(blob);
      try {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = kind === "RIDE" ? "ride-autorizado.pdf" : kind.toLowerCase() + ".xml";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setNotice("Evidencia descargada. Conserva el archivo en un lugar privado.");
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="sri-console" aria-label="Gestión segura de factura electrónica">
      <p className="hint">
        Gestiona una factura existente sin volver a generar secuencias. En esta entrega,
        solo el ambiente SRI 1 (pruebas) admite firma y consultas; producción está bloqueada.
      </p>
      <form className="sri-console-search" onSubmit={chooseInvoice}>
        <label className="field" htmlFor="sri-invoice-id">
          Identificador de factura existente (UUID)
          <input
            id="sri-invoice-id"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value.trim())}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            autoComplete="off"
            required
          />
        </label>
        <button type="submit" disabled={!company || !read || busy}>Abrir factura</button>
      </form>
      {!read && <p className="info">Tu rol no permite consultar facturas electrónicas.</p>}
      {invoice.isFetching && <p role="status">Consultando comprobante…</p>}
      {invoice.isError && <ErrorBox error={invoice.error} />}
      {record && (
        <>
          <dl className="sri-console-summary">
            <div><dt>Estado actual</dt><dd><span className="badge">{record.status}</span></dd></div>
            <div><dt>Ambiente</dt><dd>{record.environment === 1 ? "PRUEBAS" : "PRODUCCIÓN (bloqueada)"}</dd></div>
            <div><dt>Secuencia</dt><dd>{record.sequence}</dd></div>
            <div><dt>Clave de acceso</dt><dd className="mono" aria-label="Clave de acceso">{record.accessKey}</dd></div>
            <div><dt>Intentos</dt><dd>{record.attempts}</dd></div>
            <div><dt>Próximo intento</dt><dd>{record.nextAttempt || "Sin programación"}</dd></div>
          </dl>
          {!validContext && <p role="alert" className="error">
            La factura no corresponde a la sucursal seleccionada o no pertenece al ambiente de pruebas.
            Se han bloqueado las acciones.
          </p>}
          {certificate.isError && permissions.includes("sri:configure") && <ErrorBox error={certificate.error} />}
          {(
            <>
              <div className="sri-console-toolbar">
                <button type="button" disabled={busy || !signReady}
                  onClick={() => void mutate("sign")}>Firmar XML localmente</button>
                <button type="button" disabled={busy || !queryReady}
                  onClick={() => void mutate("query")}>Consultar autorización SRI</button>
                <button type="button" disabled={busy} onClick={() => void refresh()}>
                  Actualizar estado
                </button>
              </div>
              {record.status === "GENERATED" && !certificateReady &&
                <p className="info">No existe un certificado configurado para esta empresa.
                  Un administrador debe cargar un PKCS12 vigente antes de firmar.</p>}
              {!canQuerySRI && <p className="info">
                La conexión oficial al SRI está deshabilitada en el frontend.
                La firma local y la consulta de registros locales no requieren habilitarla.
              </p>}
              <div className="sri-console-toolbar">
                <button type="button" disabled={busy || !validContext} onClick={() => void download("GENERATED")}>XML generado</button>
                <button type="button" disabled={busy || !validContext || !signed} onClick={() => void download("SIGNED")}>XML firmado</button>
                <button type="button" disabled={busy || !validContext || record.status !== "AUTHORIZED"}
                  onClick={() => void download("AUTHORIZATION")}>Autorización XML</button>
                <button type="button" disabled={busy || record.status !== "AUTHORIZED"}
                  onClick={() => void download("RIDE")}>RIDE autorizado PDF</button>
              </div>
              {canSubmitSRI && validContext && record.status === "SIGNED" && record.attempts === 0 && write && (
                <fieldset className="sri-console-submit">
                  <legend>Transmisión controlada al SRI de pruebas</legend>
                  <p>Requiere conexión SRI de pruebas habilitada en el backend,
                    factura verificada y autorización del operador. Nunca usa producción.</p>
                  <label className="checkbox">
                    <input type="checkbox" checked={verified}
                      onChange={(e) => setVerified(e.target.checked)} disabled={busy} />
                    Confirmo que revisé XML, régimen, emisor, destinatario, impuestos, firma
                    vigente y habilitación para emitir en pruebas.
                  </label>
                  <label className="field">
                    Escribe EMITIR PRUEBAS seguido de la clave de acceso completa
                    <input type="text" value={authorization} autoComplete="off"
                      onChange={(e) => setAuthorization(e.target.value)} disabled={busy} />
                  </label>
                  <button type="button" className="primary" disabled={busy || !submitReady}
                    onClick={() => void mutate("submit")}>Transmitir al SRI de pruebas</button>
                </fieldset>
              )}
            </>
          )}
          {processing.data && (
            <section className="sri-console-history">
              <h3>Autorización registrada</h3>
              <p>{processing.data.authorizedAt
                ? "Fecha de autorización: " + processing.data.authorizedAt
                : "Sin autorización registrada."}</p>
            </section>
          )}
          {attempts.data && attempts.data.length > 0 && (
            <section className="sri-console-history">
              <h3>Últimos intentos de procesamiento</h3>
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Fecha</th><th>Fase</th><th>Resultado</th><th>Códigos SRI</th></tr></thead>
                  <tbody>
                    {attempts.data.map((attempt) => (
                      <tr key={attempt.id}>
                        <td>{attempt.occurredAt}</td>
                        <td>{attempt.phase}</td>
                        <td>{attempt.outcome}</td>
                        <td>{attempt.messageCodes.join(", ") || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
      {error != null && <ErrorBox error={error} />}
      {notice && <p role="status" className="success">{notice}</p>}
    </section>
  );
}
