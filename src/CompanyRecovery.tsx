import { useState } from "react";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { request } from "./api/client";
import { SchemaForm } from "./Form";
import { paths } from "./model";
import { ErrorBox } from "./Workspace";
import type { components } from "./api/generated";
export function CompanyRecovery() {
  const [id, setId] = useState("");
  const [company, setCompany] =
    useState<components["schemas"]["CompanyResponse"]>();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const qc = useQueryClient();
  return (
    <details className="panel">
      <summary>Administrar una empresa inactiva por identificador</summary>
      <p>
        Las empresas inactivas no aparecen en el selector. Consulta su
        configuración con el identificador registrado. El backend verificará tu
        permiso de administración.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setCompany(undefined);
          setError(undefined);
          setDone(false);
          if (!z.string().uuid().safeParse(id).success) {
            setError(new Error("Ingresa un identificador de empresa válido."));
            return;
          }
          setBusy(true);
          try {
            setCompany(await request(`/api/v1/companies/${id}/settings`));
          } catch (err) {
            setError(err);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="field">
          Identificador de empresa
          <input
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              setCompany(undefined);
            }}
            required
          />
        </label>
        <button disabled={busy}>Consultar configuración</button>
      </form>
      {company && (
        <>
          <h3>{company.legalName}</h3>
          <p>
            Guardar actualizará la empresa indicada con su versión actual.
            Selecciona Activo para reactivarla.
          </p>
          <SchemaForm
            key={company.id + ":" + company.version}
            schema={
              paths["/api/v1/companies/{companyId}"].put.requestBody!.content[
                "application/json"
              ].schema
            }
            defaults={company}
            busy={busy}
            submit="Confirmar actualización empresarial"
            onSubmit={async (values) => {
              setBusy(true);
              setError(undefined);
              try {
                setCompany(
                  await request(`/api/v1/companies/${id}`, {
                    method: "PUT",
                    body: JSON.stringify(values),
                  }),
                );
                setDone(true);
                await qc.invalidateQueries({ queryKey: ["companies"] });
              } catch (err) {
                setError(err);
              } finally {
                setBusy(false);
              }
            }}
          />
        </>
      )}
      {error != null && <ErrorBox error={error} />}
      <p role="status">
        {done
          ? "Configuración actualizada. Puedes seleccionar la empresa si está activa."
          : ""}
      </p>
    </details>
  );
}
