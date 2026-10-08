import { createContext, useContext, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";
import { request } from "./api/client";
export const ReferenceContext = createContext({
  company: "",
  branch: "",
  permissions: [] as string[],
});
export function ReferenceInput({
  name,
  invalid,
}: {
  name: string;
  invalid: boolean;
}) {
  const { company, branch, permissions } = useContext(ReferenceContext);
  const { register, watch } = useFormContext();
  const kind = watch("kind");
  const [active, setActive] = useState(false);
  const [page, setPage] = useState(0);
  const listId = useId();
  const key = name
    .split(".")
    .filter((p) => !/^\d+$/.test(p))
    .pop()!;
  const source: Record<string, [string, string]> = {
    productId: ["catalog/products", "catalog:read"],
    product: ["catalog/products", "catalog:read"],
    categoryId: ["catalog/lookups/categories", "catalog:read"],
    unitId: ["catalog/lookups/units", "catalog:read"],
    taxRateIds: ["catalog/tax-rates", "catalog:read"],
    warehouseId: [`inventory/warehouses?branchId=${branch}`, "inventory:read"],
    warehouse: [`inventory/warehouses?branchId=${branch}`, "inventory:read"],
    sourceWarehouseId: [
      `inventory/warehouses?branchId=${branch}`,
      "inventory:read",
    ],
    targetWarehouseId: [
      `inventory/warehouses?branchId=${branch}`,
      "inventory:read",
    ],
    partyId:
      kind === "PURCHASE"
        ? ["suppliers", "purchase:read"]
        : ["customers", "customer:read"],
    customer: ["customers", "customer:read"],
    methodId: ["payments/methods", "payment:read"],
    paymentMethodId: ["payments/methods", "payment:read"],
    user: ["members", "user:manage"],
    branch: ["branches", "branch:read"],
    roleCode: ["roles", "user:manage"],
    saleId: [`documents?branchId=${branch}&kind=SALE`, "commercial:read"],
  };
  const config = source[key];
  const enabled =
    !!config &&
    !!company &&
    permissions.includes(config[1]) &&
    (!config[0].includes("branchId=") || !!branch);
  const query = useQuery({
    queryKey: ["references", company, branch, key, kind, page],
    queryFn: ({ signal }) =>
      request<any>(
        `/api/v1/companies/${company}/${config[0]}${config[0].includes("?") ? "&" : "?"}page=${page}&size=100`,
        { signal },
      ),
    enabled: active && enabled,
    retry: false,
  });
  const rows = Array.isArray(query.data)
    ? query.data
    : query.data?.content || [];
  return (
    <>
      <input
        {...register(name)}
        aria-invalid={invalid}
        list={enabled ? listId : undefined}
        autoComplete="off"
        onFocus={() => setActive(true)}
      />
      {enabled && (
        <>
          <datalist id={listId}>
            {rows.map((r: any) => (
              <option key={r.id} value={key === "roleCode" ? r.code : r.id}>
                {r.legalName ||
                  r.name ||
                  r.fullName ||
                  r.code ||
                  `${r.documentDate || ""} ${r.status || ""}`}
              </option>
            ))}
          </datalist>
          {active && (
            <small>
              {query.isFetching
                ? "Buscando opciones…"
                : query.isError
                  ? "No se pudieron cargar las opciones. Consulta el módulo correspondiente."
                  : "Selecciona una sugerencia o pega el identificador del registro."}
              {(page > 0 || rows.length === 100) && (
                <button
                  type="button"
                  onClick={() => setPage(rows.length === 100 ? page + 1 : 0)}
                >
                  Más opciones
                </button>
              )}
            </small>
          )}
        </>
      )}
    </>
  );
}
