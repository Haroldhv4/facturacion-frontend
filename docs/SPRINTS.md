# Product backlog y sprints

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

- P0: aceptación HTTP con backend propio y PostgreSQL desechable; no hay Docker disponible en este entorno.
- P0: aceptación oficial SRI fuera del frontend; no usar datos/certificados productivos en QA.
- P1: asistentes comerciales específicos y cobertura de interacción de todas las acciones administrativas.
- P1: listado de empresas inactivas y asignaciones por sucursal requiere mejora contractual; administración por UUID disponible.
- P1: tipos estáticos extremo a extremo para el motor de operaciones y validación de respuestas.
- P1: mejorar traducciones de campos menos frecuentes, errores del backend y estados; auditoría formal WCAG y pruebas con lectores de pantalla.
- P2: exportación de reportes, filtros de servidor donde hoy no existen y persistencia de preferencias no sensibles.
- Bloqueado por backend: recuperación por correo, notificaciones de invitación, homologación tributaria/regímenes especiales.

No se simulan estos pendientes en la aplicación. Fixtures solo están en pruebas y nunca se activan con una variable de producción.
