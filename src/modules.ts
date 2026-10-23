import { paths } from "./model";
export type Action = {
  title: string;
  method: string;
  path: string;
  permission?: string;
};
export type Module = {
  id: string;
  title: string;
  group: string;
  description: string;
  permission?: string;
  actions: Action[];
};
const definitions: [string, string, string, string, string, string[]][] = [
  [
    "customers",
    "Clientes",
    "Relaciones",
    "Gestiona tus clientes y sus direcciones.",
    "customer",
    [
      "list_4",
      "create_4",
      "get_1",
      "update_1",
      "list_5",
      "create_5",
      "update_2",
    ],
  ],
  [
    "suppliers",
    "Proveedores",
    "Relaciones",
    "Directorio de proveedores y datos de contacto.",
    "purchase",
    ["list", "create_1", "get", "update"],
  ],
  [
    "products",
    "Productos",
    "Operaciones",
    "Catálogo, precios, categorías, unidades e impuestos.",
    "catalog",
    [
      "list_6",
      "create_6",
      "get_2",
      "update_3",
      "prices",
      "lookups",
      "createLookup",
      "updateLookup",
      "taxes",
      "tax",
    ],
  ],
  [
    "inventory",
    "Inventario",
    "Operaciones",
    "Existencias, kardex, ajustes y transferencias.",
    "inventory",
    ["warehouses", "create_2", "stock", "kardex", "adjust", "transfer"],
  ],
  [
    "documents",
    "Compras y ventas",
    "Operaciones",
    "Compras, cotizaciones, pedidos y ventas con trazabilidad.",
    "commercial",
    [
      "list_3",
      "create_3",
      "get_4",
      "confirm",
      "cancel_1",
      "convert",
      "receive",
    ],
  ],
  [
    "payments",
    "Pagos",
    "Finanzas",
    "Cobros, pagos parciales y reversos auditados.",
    "payment",
    ["methods", "method", "list_2", "pay", "cancel"],
  ],
  [
    "sri",
    "Facturación SRI",
    "Finanzas",
    "Emisión de pruebas, firma offline, seguimiento y descarga autorizada.",
    "sri",
    [
      "list_1",
      "issue",
      "get_3",
      "process",
      "artifact",
      "ride",
      "config",
      "certificate",
    ],
  ],
  [
    "reports",
    "Reportes",
    "Finanzas",
    "Resultados por período y existencias actuales.",
    "report",
    ["totals", "products", "parties", "taxes_1", "inventory"],
  ],
  [
    "organization",
    "Empresa y sucursales",
    "Administración",
    "Organización, establecimientos y estado empresarial.",
    "company",
    [
      "getCompany",
      "createCompany",
      "settings",
      "update_4",
      "listBranches",
      "createBranch",
      "updateBranch",
    ],
  ],
  [
    "users",
    "Usuarios y roles",
    "Administración",
    "Miembros, roles, asignaciones e invitaciones.",
    "user",
    [
      "members",
      "create",
      "roles",
      "assign",
      "remove",
      "assignBranch",
      "removeBranch",
      "removeMember",
      "invite",
      "revoke_1",
    ],
  ],
  [
    "audit",
    "Auditoría",
    "Administración",
    "Registro de operaciones del contexto autorizado.",
    "audit",
    ["audit"],
  ],
  [
    "account",
    "Mi cuenta",
    "Administración",
    "Sesiones, contraseña e invitaciones recibidas.",
    "",
    ["sessions", "revoke", "revokeAll", "password", "list_7", "accept"],
  ],
];
const names: Record<string, string> = {
  list: "Consultar proveedores",
  create_1: "Nuevo proveedor",
  get: "Detalle del proveedor",
  update: "Editar proveedor",
  list_4: "Consultar clientes",
  create_4: "Nuevo cliente",
  get_1: "Detalle del cliente",
  update_1: "Editar cliente",
  list_5: "Direcciones",
  create_5: "Nueva dirección",
  update_2: "Editar dirección",
  list_6: "Consultar productos",
  create_6: "Nuevo producto",
  get_2: "Detalle del producto",
  update_3: "Editar producto",
  prices: "Historial de precios",
  lookups: "Categorías y unidades",
  createLookup: "Crear categoría / unidad",
  updateLookup: "Editar categoría / unidad",
  taxes: "Consultar impuestos",
  tax: "Nuevo impuesto",
  warehouses: "Consultar bodegas",
  create_2: "Nueva bodega",
  stock: "Existencias",
  kardex: "Kardex",
  adjust: "Ajustar existencias",
  transfer: "Transferir entre bodegas",
  list_3: "Consultar documentos",
  create_3: "Nuevo documento",
  get_4: "Detalle del documento",
  confirm: "Confirmar documento",
  cancel_1: "Cancelar documento",
  convert: "Convertir documento",
  receive: "Recibir mercadería",
  methods: "Métodos de pago",
  method: "Nuevo método",
  list_2: "Historial de pagos",
  pay: "Registrar pago",
  cancel: "Reversar pago",
  list_1: "Consultar facturas",
  issue: "Generar factura",
  get_3: "Detalle de factura",
  process: "Firma y seguimiento SRI",
  artifact: "Descargar XML",
  ride: "Descargar RIDE",
  config: "Configurar emisión",
  certificate: "Cargar certificado",
  totals: "Totales del período",
  products: "Ventas por producto",
  parties: "Resultados por tercero",
  taxes_1: "Desglose de impuestos",
  inventory: "Valor de inventario",
  getCompany: "Consultar empresa",
  createCompany: "Crear empresa",
  settings: "Configuración empresarial",
  update_4: "Editar empresa",
  listBranches: "Consultar sucursales",
  createBranch: "Nueva sucursal",
  updateBranch: "Editar sucursal",
  members: "Consultar miembros",
  create: "Crear usuario",
  roles: "Roles y permisos",
  assign: "Asignar rol",
  remove: "Revocar rol",
  assignBranch: "Asignar sucursal",
  removeBranch: "Retirar sucursal",
  removeMember: "Retirar miembro",
  invite: "Invitar usuario",
  revoke_1: "Revocar invitación",
  audit: "Consultar auditoría",
  sessions: "Mis sesiones",
  revoke: "Revocar sesión",
  revokeAll: "Cerrar todas las sesiones",
  password: "Cambiar contraseña",
  list_7: "Mis invitaciones",
  accept: "Aceptar invitación",
};
export const modules: Module[] = definitions.map(
  ([id, title, group, description, domain, ids]) => ({
    id,
    title,
    group,
    description,
    permission: domain
      ? `${domain}:${domain === "user" ? "manage" : "read"}`
      : undefined,
    actions: ids.map((opId) => {
      for (const [path, methods] of Object.entries(paths))
        for (const [method, op] of Object.entries(methods))
          if (op.operationId === opId) {
            let d = domain;
            if (
              domain === "company" &&
              (opId.includes("Branch") || opId === "listBranches")
            )
              d = "branch";
            const permission =
              (opId === "certificate" || opId === "config") && d === "sri"
                ? "sri:configure"
                : opId === "createCompany" || !d
                  ? undefined
                  : `${d}:${d === "user" ? "manage" : method === "get" ? (opId === "settings" ? "write" : "read") : "write"}`;
            return { title: names[opId] || opId, path, method, permission };
          }
      throw new Error(opId);
    }),
  }),
);
export function allowed(action: Action, permissions: string[], kind?: string) {
  if (action.path.endsWith("/receipts"))
    return permissions.includes("purchase:write");
  if (action.path.endsWith("/convert"))
    return permissions.includes("commercial:write");
  if (action.path.includes("/documents") && !action.path.includes("/payments"))
    return permissions.includes(
      `${kind === "PURCHASE" ? "purchase" : "commercial"}:${action.method === "get" ? "read" : "write"}`,
    );
  return !action.permission || permissions.includes(action.permission);
}
