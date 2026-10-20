import spec from "../contracts/openapi.json";
import { z } from "zod";
export type Schema = {
  title?: string;
  description?: string;
  inputMode?: "numeric";
  type?: string;
  format?: string;
  $ref?: string;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
  default?: unknown;
};
export type Operation = {
  operationId: string;
  parameters?: {
    name: string;
    in: string;
    required?: boolean;
    schema: Schema;
  }[];
  requestBody?: { content: Record<string, { schema: Schema }> };
};
export const paths = spec.paths as unknown as Record<
  string,
  Record<string, Operation>
>;
export const resolve = (s: Schema): Schema =>
  s.$ref
    ? (spec.components.schemas as Record<string, Schema>)[
        s.$ref.split("/").pop()!
      ]
    : s;
export function validator(raw: Schema): z.ZodType {
  const s = resolve(raw);
  if (s.type === "object") {
    const fields: Record<string, z.ZodType> = {};
    for (const [k, v] of Object.entries(s.properties || {}))
      fields[k] = s.required?.includes(k)
        ? validator(v)
        : z.preprocess(
            (x) =>
              x == null ||
              x === "" ||
              (typeof x === "number" && Number.isNaN(x))
                ? undefined
                : x,
            validator(v).optional(),
          );
    return z.object(fields);
  }
  if (s.type === "array")
    return z
      .array(validator(s.items || {}))
      .min(s.minItems || 0)
      .max(s.maxItems || 100);
  if (s.type === "boolean") return z.boolean();
  if (s.type === "number" || s.type === "integer") {
    let n = z.number();
    if (s.type === "integer") n = n.int();
    if (s.minimum !== undefined) n = n.min(s.minimum);
    if (s.maximum !== undefined) n = n.max(s.maximum);
    if (s.exclusiveMinimum !== undefined) n = n.gt(s.exclusiveMinimum);
    return n;
  }
  let t = z.string().min(Math.max(1, s.minLength || 0), "Campo obligatorio");
  if (s.maxLength) t = t.max(s.maxLength);
  if (s.pattern)
    t = t.regex(new RegExp("^(?:" + s.pattern + ")$"), "Formato inválido");
  if (s.format === "uuid") t = t.uuid("Selecciona un identificador válido");
  if (s.format === "email") t = t.email("Correo inválido");
  if (s.format === "date") t = t.regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");
  if (s.enum) return z.enum(s.enum as [string, ...string[]]);
  return t;
}
export const labels: Record<string, string> = {
  email: "Correo electrónico",
  password: "Contraseña",
  fullName: "Nombre completo",
  legalName: "Razón social",
  tradeName: "Nombre comercial",
  identificationType: "Tipo de identificación",
  identification: "Identificación",
  phone: "Teléfono",
  address: "Dirección",
  status: "Estado",
  active: "Activo",
  version: "Versión",
  name: "Nombre",
  code: "Código",
  ruc: "RUC",
  branchId: "Sucursal",
  companyId: "Empresa",
  warehouseId: "Bodega",
  partyId: "Cliente / proveedor",
  productId: "Producto",
  quantity: "Cantidad",
  unitPrice: "Precio unitario",
  unitCost: "Costo unitario",
  discount: "Descuento",
  documentDate: "Fecha del documento",
  lines: "Detalle",
  kind: "Tipo",
  categoryId: "Categoría",
  unitId: "Unidad",
  taxIds: "Impuestos",
  price: "Precio",
  sku: "SKU",
  reason: "Motivo",
  amount: "Importe",
  reference: "Referencia",
  methodId: "Método de pago",
  paymentMethodId: "Método de pago",
  saleId: "Venta",
  targetKind: "Convertir a",
  lineId: "Línea del documento",
  sourceWarehouseId: "Bodega de origen",
  targetWarehouseId: "Bodega de destino",
  delta: "Variación de stock",
  environment: "Ambiente SRI (1 pruebas / 2 producción)",
  emissionPoint: "Punto de emisión",
  matrixAddress: "Dirección matriz",
  branchAddress: "Dirección sucursal",
  accountingRequired: "Obligado a llevar contabilidad",
  providerRuc: "RUC del proveedor de software",
  fiscalProfile: "Perfil tributario del emisor",
  fiscalValidFrom: "Perfil fiscal verificado desde",
  fiscalValidTo: "Perfil fiscal válido hasta",
  label: "Etiqueta",
  city: "Ciudad",
  province: "Provincia",
  countryCode: "País (EC)",
  postalCode: "Código postal",
  currentPassword: "Contraseña actual",
  newPassword: "Nueva contraseña",
  roleCode: "Rol",
  from: "Desde",
  to: "Hasta",
  q: "Buscar",
  total: "Total",
  net: "Subtotal",
  tax: "Impuestos",
  paid: "Pagado",
  balance: "Saldo",
  documents: "Documentos",
  validFrom: "Vigente desde",
  validTo: "Vigente hasta",
  rate: "Tarifa (%)",
  sriTaxCode: "Código impuesto SRI",
  sriPercentageCode: "Código porcentaje SRI",
  sriCode: "Código SRI",
  occurredAt: "Fecha",
  operation: "Operación",
  user: "Usuario",
  customer: "Cliente",
  document: "Documento",
  warehouse: "Bodega",
  product: "Producto",
  branch: "Sucursal",
  id: "Identificador",
  type: "Tipo de XML",
  file: "Certificado PKCS12",
  personType: "Tipo de persona",
  taxRateIds: "Tarifas de impuesto",
  description: "Descripción",
  received: "Cantidad recibida",
  party: "Datos fiscales",
  taxes: "Impuestos aplicados",
  permissions: "Permisos",
  actorId: "Usuario responsable",
  entityId: "Registro afectado",
  details: "Detalles",
  sourceId: "Documento de origen",
  operationId: "Operación",
  averageCost: "Costo promedio",
  value: "Valor",
  accessKey: "Clave de acceso",
  attempts: "Intentos",
  errorMessage: "Mensaje SRI",
  accessExpiresAt: "Vencimiento de acceso",
  refreshExpiresAt: "Vencimiento de renovación",
  expiresAt: "Vencimiento",
  revoked: "Revocada",
  companyName: "Empresa",
};
export const enumLabels: Record<string, string> = {
  PURCHASE: "Compra",
  QUOTE: "Cotización",
  ORDER: "Pedido",
  SALE: "Venta",
  PRODUCT: "Producto",
  SERVICE: "Servicio",
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
  NATURAL: "Persona natural",
  LEGAL: "Persona jurídica",
  CEDULA: "Cédula",
  PASSPORT: "Pasaporte",
  FOREIGN: "Identificación extranjera",
  DRAFT: "Borrador",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
  AUTHORIZED: "Autorizado",
  GENERAL_NON_SPECIAL_NON_WITHHOLDING: "Régimen general · no especial · no agente de retención",
  GENERATED: "Generado",
  SIGNED: "Firmado",
  RECEIVED: "Recibido",
  RETRY_PENDING: "Reintento pendiente",
  REJECTED: "Rechazado",
  categories: "Categorías",
  units: "Unidades",
};
export const label = (key: string) => labels[key] || key;
export const money = (v: number) =>
  new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(
    v,
  );
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
