# Arquitectura y decisiones

## Contexto auditado

Backend fijado en `c50c3f99a00fe1d48f931d255d356355b720e445`, rama main. Repositorios privados accesibles; frontend inicialmente vacío. Se revisaron README, arquitectura, flujos API, OpenAPI, controladores, DTO y autorizaciones de servicios. No se modificó el backend ni sus datos.

## ADR 001: aplicación y contratos

React 19, TypeScript estricto, Vite 7, React Router 7, TanStack Query 5, React Hook Form 7, Zod 4. Radix Dialog implementa foco, Escape y semántica de confirmaciones; controles HTML nativos mantienen accesibilidad. Versiones exactas y transitivas fijadas en package-lock.json. Node 24 utilizado para QA. Vitest 5 se eligió tras detectar vulnerabilidades en Vitest 3; instalación final auditada sin vulnerabilidades conocidas.

`contracts/backend.openapi.json` conserva el export original. `scripts/contracts.mjs` produce `contracts/openapi.json` aplicando correcciones auditables; openapi-typescript genera `src/api/generated.ts`. `src/modules.ts` registra pantallas, operaciones y permisos; `src/model.ts` adapta esquemas a Zod. `Workspace` ofrece consultas y operaciones del registro con formularios, referencias, paginación y confirmación. El cliente utiliza tipos generados para identidad/contexto y respuestas de dashboard; el motor de formularios dinámicos utiliza validación Zod en runtime. No todas las llamadas dinámicas tienen comprobación estática de request/response: deuda técnica explícita.

## ADR 002: incompatibilidades OpenAPI

Tres DTO Java usan el nombre Request. El export resuelve las peticiones de direcciones e invitaciones al esquema de proveedor. Corrección local: AddressRequest deriva de `customer/api/AddressContracts.java`; InvitationRequest deriva de `security/api/InvitationController.java`. No cambia URLs ni payloads aceptados. Solución recomendada del backend: nombres únicos con anotaciones Schema y regeneración del export. No aplicada en esta entrega.

El export permite cero líneas de documento/recepción mientras los servicios exigen al menos una. La interfaz y el backend conservan validación; revisar restricciones de colecciones antes de sustituir el contrato. Los listados mezclan arreglos paginados y PageResponse. Para arreglos no se inventa un total; Siguiente depende del tamaño recibido y puede llegar a una página vacía.

## ADR 003: seguridad y concurrencia

Tokens exclusivamente en memoria. Recargar requiere login. Refresh compartido serializa peticiones concurrentes y sustituye ambos tokens; una sesión cerrada no se restaura por respuestas tardías. El cierre borra caché. Empresa/sucursal forman parte de todas las claves relevantes; cambiar empresa cancela consultas y elimina caché contextual. Cambio de sucursal desmonta formularios y resultados. El backend valida de nuevo permisos, estado organizativo y pertenencia.

No hay secretos compilados. Variables VITE son públicas; solo URL. HTTP se permite para localhost/127.0.0.1; despliegue exige HTTPS. Certificado multipart no se almacena en caché ni disco; carga requiere página HTTPS y límite 1 MB. Contraseñas excluidas de la confirmación. React escapa texto; no se inserta HTML SRI en el DOM. XML/RIDE se descargan como blob con Authorization, nunca token en URL.

Cada intención idempotente recibe un UUID; el fingerprint incluye URL y payload. Reintentos sin cambios conservan UUID mientras permanece la pantalla. Cambiar datos crea otra intención. Mutaciones no tienen reintento automático y bloquean doble envío. No se persisten intenciones al recargar: después de cerrar o recargar, consultar estado antes de repetir una operación incierta.

## ADR 004: UX y límites

Interfaz española, USD/es-EC, fechas civiles de Ecuador (America/Guayaquil), tema claro/oscuro, navegación adaptable, estados de carga/error/vacío. Dashboard solo obtiene totales reales autorizados; sin respuesta muestra guiones. Sugerencias paginadas para referencias disponibles, con ingreso por identificador como alternativa. Las pantallas avanzadas siguen un patrón administrativo de contratos: están pendientes asistentes de negocio más guiados, especialización de tablas, traducción exhaustiva de enums/errores del servidor y selectores cruzados de documentos/recepciones.

El directorio de sucursales no informa asignaciones operativas del usuario. Se muestran sucursales activas del directorio autorizado; el servidor puede responder 403 para una operación en una sucursal no asignada. No se interpreta branch:read como branch:all.

La API de contextos solo lista empresas activas. El apartado de administración por UUID permite consultar settings y actualizar/reactivar una empresa inactiva; el backend verifica company:write. El usuario debe conservar su identificador porque no existe directorio de empresas inactivas.

## ADR 005: aceptación HTTP aislada y ciclo de formularios

scripts/acceptance-full.ps1 orquesta un Compose propio, PostgreSQL sin puerto host,
backend loopback y Vite sin reutilización. E2E reales viven en e2e-real; no interceptan
transporte. APIRequestContext prepara/verifica efectos y Playwright ejecuta formularios.
Artefactos efímeros quedan fuera del repositorio. SRI externo queda desactivado.

La selección para editar se distingue del borrador de alta. Una alta exitosa conserva
solo parámetros de ruta, limpia campos y consulta la colección compatible. Edición
combina respuesta/versiones y contexto. Error conserva borrador e intención idempotente.
Los null opcionales del servidor se normalizan; obligatorios siguen siendo estrictos.
Los roles sin branch:read pueden introducir UUID asignado; no adquieren permisos y
el backend decide acceso. Un selector de asignaciones requiere contrato adicional.
