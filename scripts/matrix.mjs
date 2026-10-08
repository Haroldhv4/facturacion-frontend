import fs from "node:fs";
const spec = JSON.parse(fs.readFileSync("contracts/openapi.json", "utf8"));
const moduleFor = (p) =>
  p.includes("/auth/")
    ? "Autenticación"
    : p.includes("/customers")
      ? "Clientes / direcciones"
      : p.includes("/suppliers")
        ? "Proveedores"
        : p.includes("/catalog")
          ? "Catálogo"
          : p.includes("/inventory")
            ? "Inventario"
            : p.includes("/payments")
              ? "Pagos"
              : p.includes("/documents")
                ? "Compras / cotizaciones / pedidos / ventas"
                : p.includes("/sri")
                  ? "SRI"
                  : p.includes("/reports")
                    ? "Reportes"
                    : p.includes("/audit")
                      ? "Auditoría"
                      : p.includes("/me/")
                        ? "Cuenta / contexto"
                        : p.includes("/members") ||
                            p.includes("/roles") ||
                            p.includes("/users") ||
                            p.includes("/invitations")
                          ? "Usuarios / roles"
                          : "Empresa / sucursales";
let text =
  "# Matriz de integración\n\nBackend: c50c3f99a00fe1d48f931d255d356355b720e445. Generada del contrato normalizado; permisos auditados en src/modules.ts y servicios Java. Los UUID son recursos del contexto seleccionado.\n\n| Pantalla | Método | Endpoint | Esquema de entrada |\n|---|---|---|---|\n";
let count = 0;
for (const [p, methods] of Object.entries(spec.paths))
  for (const [m, o] of Object.entries(methods)) {
    const content = o.requestBody?.content;
    const schema =
      content?.["application/json"]?.schema?.$ref?.split("/").pop() ||
      (content?.["multipart/form-data"] ? "multipart file/password" : "—");
    text += `| ${moduleFor(p)} | ${m.toUpperCase()} | \`${p}\` | ${schema} |\n`;
    count++;
  }
text += `\n${Object.keys(spec.paths).length} rutas; ${count} operaciones. Login/refresh/logout y me/companies viven en el shell/cliente. Las demás operaciones están registradas en los módulos.\n\nNo existen endpoints de recuperación por correo; no se inventan. Listas con page=0 y size=20, máximo backend 100. Consultas de reportes necesitan branchId/kind/from/to. Mutaciones con requestId conservan clave durante reintentos. Errores 400/401/403/404/409 se presentan sin convertirlos en resultados exitosos.\n`;
fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync("docs/INTEGRATION-MATRIX.md", text);
