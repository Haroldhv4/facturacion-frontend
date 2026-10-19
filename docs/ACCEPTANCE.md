# Informe de aceptación — 7 de octubre de 2026 (Ecuador)

> Informe histórico. La auditoría del 16 de octubre con HTTP real, cobertura actual y defectos está en [AUDIT-FUNCTIONAL-2026-10-16.md](AUDIT-FUNCTIONAL-2026-10-16.md).

## Alcance verificable

Se entrega un frontend de desarrollo sobre contratos reales, no una certificación de producto listo para producción. Backend auditado: `c50c3f99a00fe1d48f931d255d356355b720e445`. Se conservó el repositorio backend sin cambios. Los 101 tests Java son evidencia reportada por el backend; no se reejecutaron aquí.

| Área                                | Implementación                                                                  | Verificación y límites                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Sesión                              | Login/logout, refresh serializado, tokens en memoria, revocación                | Unitarias de concurrencia, expiración, cierre y respuestas tardías; login/logout E2E  |
| Contextos/permisos                  | Empresa/sucursal, caché contextual, navegación/acciones por permisos            | Cambio de empresa y rol de lectura E2E; backend mantiene barrera definitiva           |
| Dashboard                           | Totales reales del endpoint reports/totals                                      | E2E con respuesta controlada; sin métricas ficticias en runtime                       |
| Empresas/sucursales                 | Crear, consultar, editar con versión; recuperación de empresa inactiva por UUID | Registro contractual; recuperación administrativa necesita aceptación HTTP            |
| Usuarios/roles                      | Miembros, creación, roles, sucursales, invitaciones                             | Endpoints/permisos auditados; ruta sin permiso bloqueada en E2E                       |
| Clientes/direcciones/proveedores    | Consulta, creación y edición según API                                          | Colisión Request corregida localmente; selección y versión de cliente probadas        |
| Catálogo/precios                    | Productos, categorías, unidades, impuestos e historial                          | Contratos, sugerencias de referencias, formularios; flujos integrales pendientes HTTP |
| Inventario                          | Bodegas, stock, kardex, ajustes y transferencias                                | Contratos y permisos; persistencia/stock pendiente HTTP                               |
| Compras/cotizaciones/pedidos/ventas | Crear, consultar, confirmar/cancelar, convertir y recibir                       | Creación PURCHASE y SALE E2E; transacciones de recepción/conversión pendientes HTTP   |
| Pagos                               | Métodos, historial, registrar y reversar                                        | E2E de pago con respuesta perdida conserva requestId; saldo real pendiente HTTP       |
| SRI                                 | Configuración/certificado, emisión/proceso, consulta, XML/RIDE                  | XML autenticado E2E, estados explícitos; sin red SRI ni certificados reales           |
| Reportes/auditoría                  | Totales/productos/terceros/impuestos/inventario y eventos                       | Matriz/contratos, filtros y paginación; sin aceptación fiscal/contable                |
| Cuenta                              | Sesiones, contraseña, invitaciones                                              | Contratos; cierre de todas/cambio de contraseña termina sesión local                  |

## Evidencia local

- ESLint y TypeScript: verificados sin desactivar reglas de compilación ni excluir pruebas del tipado.
- Compilación Vite: exitosa. Bundle principal aproximadamente 552 kB / 162 kB gzip; advertencia de tamaño pendiente de división de código. Avisos de anotaciones de Zod no impiden compilación.
- Vitest/RTL: **20 pruebas aprobadas**, cuatro archivos, cero omitidas.
- Playwright: **18 casos aprobados** en Chromium de escritorio y emulación móvil. Login/logout, contexto, permisos, edición/versionado, errores de red, compras/ventas, pago idempotente, descarga XML y anchura móvil.
- Cobertura V8 **de todas las fuentes**, excluyendo código generado, bootstrap, fixtures y tests: líneas **52,71 % (223/423)**; sentencias 51,64 %; ramas 52,77 %; funciones 44,53 %. La cobertura E2E no se agrega a V8. App y recuperación empresarial no tienen cobertura unitaria; no se ocultan del denominador.
- Auditoría npm: cero vulnerabilidades conocidas tras actualizar Vitest y coverage-v8 a 5.0.3. No implica ausencia de vulnerabilidades futuras.
- Revisión visual de capturas de dashboard escritorio/móvil; controles de no desbordamiento. No equivale a auditoría formal WCAG ni dispositivos físicos.

Artefactos reproducibles: `coverage/index.html`, `coverage/coverage-summary.json`, `playwright-report/index.html` y `test-results/`. CI los sube como quality-reports. Los binarios/resultados no se versionan.

## Limitaciones de aceptación

1. **HTTP real pendiente:** no se encontró Docker ni PostgreSQL instalado en el entorno Windows; no se levantó una instancia backend propia. Se siguió la autorización del usuario de continuar con contratos/mocks. No se usó localhost productivo, información tributaria ni credenciales reales.
2. Las pruebas interceptadas comprueban comportamiento del navegador y payloads, no CORS/Spring/PostgreSQL, autorizaciones reales ni transacciones de stock/saldo.
3. El motor administrativo cubre las 80 operaciones, pero la experiencia comercial requiere más especialización para comercialización: asistentes, tablas de detalle y traducción completa de errores/estados. No se declara un ERP comercialmente terminado.
4. No hay soporte backend para recuperación por correo, envío automático de invitaciones ni homologación SRI. No se simula éxito para estos casos.
5. Reintentos idempotentes sobreviven en la pantalla actual; recargar pierde la intención local. Consultar historial/estado antes de repetir tras un reload.
6. Se conserva alternativa por UUID para relaciones sin selector completo y empresas inactivas. Las sucursales visibles pueden no estar asignadas operativamente; backend rechaza con 403.

## Publicación

Código publicado en rama `feat/erp-frontend`, con commits descriptivos y sin force-push. [PR #1](https://github.com/Haroldhv4/facturacion-frontend/pull/1) abierto contra `main`, sin fusionar. El usuario autorizó explícitamente inicializar main con el README base después del rechazo preventivo de la revisión automática.

`main` es la rama predeterminada. Protección aplicada y verificada: PR obligatorio, control `quality` con actualización estricta, conversaciones resueltas, administradores incluidos, force-push y borrado bloqueados. No se exige un aprobador adicional (repositorio individual); la revisión del PR sigue disponible.

Actions está configurado y ejecuta controles remotos. La evidencia local anterior está cerrada; consultar los checks del PR para el resultado del último commit remoto. No se infiere CI aprobado a partir de pruebas locales.
