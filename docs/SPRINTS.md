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
