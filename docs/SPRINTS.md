# Product backlog y sprints

## Sprint 7 — Certificado electrónico: carga única por empresa (en revisión)

Historia: como administrador de negocio quiero subir el PKCS12 y su clave una sola
vez, conocer si está guardado y evitar sustituciones accidentales al facturar.

Incremento: formulario existente reforzado con estado protegido por compañía,
permiso sri:configure, reemplazo explícito, validación local de extensión/tamaño,
navegación por empresas sin heredar la confirmación, HTTP limitado a loopback y
HTTPS obligatorio fuera de localhost. Pruebas RTL/Vitest añadidas.
[Contrato, riesgos y requisitos](SRI-CERTIFICATE-ONBOARDING.md).

**Sin aceptación aún:** ejecutar lint, typecheck, Vitest, build y pruebas HTTP con
el backend del PR #1 de facturacion-backend. No usar certificados legítimos ni SRI
real en CI. El PR #2 es un borrador apilado sobre feat/erp-frontend.


No se presenta una iteración como aceptación productiva. El estado implementado corresponde al código; ver ACCEPTANCE para evidencia ejecutada y límites.

| Sprint | Backlog                                                             | Resultado                                                                              |
| ------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 0      | Acceso, auditoría API/seguridad, matriz, arquitectura               | Backend fijado por SHA; colisiones documentadas; contratos originales y normalizados   |
| 1      | Stack, identidad, renovación, contextos, shell responsive           | Login/logout, refresh serializado, aislamiento de caché, permisos, temas               |
| 2      | Organización, usuarios, clientes/direcciones, proveedores, catálogo | Formularios de creación/edición y consultas según endpoints; versiones conservadas     |
| 3      | Inventario, documentos, recepción/conversión, pagos                 | Operaciones registradas, referencias, confirmaciones, idempotencia y bloqueos de envío |
| 4      | SRI, reportes, auditoría, cuenta                                    | Seguimiento/artefactos, dashboard real, consultas por fechas, sesiones e invitaciones  |
| 5      | Lint, tipos, unitarias, integración UI, E2E, CI y publicación       | Evidencia en informe de aceptación; pruebas con transporte controlado                  |

## Pendientes priorizados

- Sprint 6: aceptación HTTP implementada con entorno desechable; evidencia y criterios en AUDIT-FUNCTIONAL-2026-10-16.md.
- P0: aceptación oficial SRI fuera del frontend; no usar datos/certificados productivos en QA.
- P1: asistentes comerciales específicos y cobertura de interacción de todas las acciones administrativas.
- P1: listado de empresas inactivas y asignaciones por sucursal requiere mejora contractual; administración por UUID disponible.
- P1: tipos estáticos extremo a extremo para el motor de operaciones y validación de respuestas.
- P1: mejorar traducciones de campos menos frecuentes, errores del backend y estados; auditoría formal WCAG y pruebas con lectores de pantalla.
- P2: exportación de reportes, filtros de servidor donde hoy no existen y persistencia de preferencias no sensibles.
- Bloqueado por backend: recuperación por correo, notificaciones de invitación, homologación tributaria/regímenes especiales.

No se simulan estos pendientes en la aplicación. Fixtures solo están en pruebas y nunca se activan con una variable de producción.

## Sprint 6 — auditoría funcional automatizada

Objetivo: reproducir la aceptación Windows sin datos de desarrollo ni dependencias SRI.
Criterios: runner aislado con limpieza, unitarias/mocks/reales separados, persistencia
verificada por HTTP, permisos y tenant, recorridos comerciales, errores de formulario,
doble envío, accesibilidad, informes de fallos y matriz honesta de escenarios no cubiertos.
La ejecución final y CI se registran en AUDIT-FUNCTIONAL-2026-10-16.md.

Cierre local del sprint 6: aceptación completa aprobada el 16 de octubre y verificada
documentalmente el 18; 31 unitarias, 20 E2E con mocks y 6 E2E HTTP real. Cobertura de líneas
80,86 %. CI de código aprobada. PR #1 continúa abierto, sin fusión. Las exclusiones
del informe permanecen explícitas, incluida la aceptación oficial SRI.

**Control de permisos de GitHub:** la sincronización de tipos se realizó
una vez mediante un workflow temporal en la rama del PR. Tras quedar
`src/api/generated.ts` versionado y comprobado en CI, se retiró
el workflow de autoescritura para no conservar permisos `contents:write`
innecesarios. Los cambios futuros de contrato se generan con
`npm run generate` y el CI de solo lectura obliga a verificar el diff.

**CI final Sprint 8:** workflow
[Frontend quality #71](https://github.com/Haroldhv4/facturacion-frontend/actions/runs/39375751602)
en la rama `feat/sri-certificate-one-time`, revisión `4a5802e`:
**SUCCESS**. `npm ci`, normalización y diff OpenAPI, lint,
typecheck, cobertura Vitest (**44/44 tests PASS**, 7 archivos,
**80,30 % líneas**), build, `npm audit --audit-level=moderate`
(**0 vulnerabilidades**) y Playwright interceptado (**20/20 PASS**,
escritorio/móvil) todos aprobados. En el ciclo se corrigieron
pruebas de contrato especializado, bloqueo visual por contexto
inválido y selección del archivo PKCS12 desde `input.files`.

**Todavía pendiente:** ejecutar aceptación de HTTP real aislado con
backend V20 y revisar manualmente las pantallas de administrador,
operador y negocio. No se ha ejecutado un envío SRI oficial ni una
firma con un PKCS12 vigente. El PR #2 se mantiene en borrador y
apilado sobre PR #1.

## Sprint 8 — Frontend SRI con controles de firma y autorización (20-10-2026)

**Objetivo:** completar el recorrido de facturación electrónica de pruebas
sin depender de la renovación del certificado real, ni enviar involuntariamente
comprobantes al SRI. Incremento en el PR #2, apilado sobre el PR #1.

Historias y entregables:

- **FE-SRI-01:** seleccionar una factura existente por UUID en el contexto
  empresa/sucursal, consultar estado, secuencia e intentos sin reemitir.
- **FE-SRI-02:** firmar XML offline solo con estado `GENERATED` y
  permisos `sri:write`, comprobando configuración de certificado cuando el
  usuario tiene `sri:configure`; el backend valida siempre la firma.
- **FE-SRI-03:** consultar autorización oficial solo si se habilita la red
  de pruebas de modo explícito; descargas limitadas al estado del XML y
  RIDE PDF únicamente para `AUTHORIZED`.
- **FE-SRI-04:** transmisión de pruebas bloqueada por defecto.
  Requiere ambas banderas locales, `SIGNED`, 0 intentos, checkbox
  de revisión fiscal y texto `EMITIR PRUEBAS <clave>`. No permite
  producción ni reintentos automáticos.
- **FE-SRI-05:** alinear configuración fiscal frontend con backend V20,
  exigir perfil y vigencia, asociarla a la sucursal seleccionada y
  rechazar el ambiente 2 desde UI.
- **FE-SRI-06:** traducir `CERTIFICATE_VALIDITY` sin exponer material
  criptográfico; eliminar formularios multipart no protegidos.
- **FE-SRI-07:** actualizar especificación OpenAPI normalizada y tipos
  TypeScript generados, con comprobación de reproducibilidad en CI;
  pruebas de permisos, firma, ambiente, descarga y errores.
- **FE-SRI-08:** actualizar matriz, instalación, criterios de aceptación,
  documentación Scrum y accesibilidad del panel responsive.

**Seguridad validada en código:** no se transmite SRI desde la UI con las
banderas por defecto; el backend mantiene su propia barrera de red,
entorno y permisos. La lectura y firma local no evitan revisar la
integridad fiscal del XML ni sustituyen el certificado vigente.

**Aceptación pendiente a registrar:** GitHub Actions debe aprobar
contrato generado, ESLint, `tsc`, Vitest/coverage, build, auditoría y
E2E con mocks. Aceptación HTTP real con backend V20:
`./scripts/acceptance-full.ps1 -BackendPath ../facturacion-backend`
en Windows, únicamente tras estabilizar la suite básica. La
homologación real SRI y la firma de un comprobante con certificado
legítimo siguen bloqueadas por vencimiento del certificado de prueba
del propietario. No afirmar producción ni cierre completo del frontend.

