# Auditoría funcional automatizada — 16 de octubre de 2026

PR #1, rama feat/erp-frontend. No fusionado. Backend c50c3f99a00fe1d48f931d255d356355b720e445.
Este documento complementa el informe histórico del 7 de octubre; no declara producción.

## Defectos encontrados y corregidos

| Defecto                                                     | Causa y corrección                                                                                                                                                   | Regresión                                 |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Alta deja campos del registro recién creado                 | Se confundían respuesta/selección y borrador. Alta limpia campos, conserva parámetros padre, invalida consultas y consulta la colección cuando existe GET compatible | Vitest y HTTP sucursal/cliente/producto   |
| Editar registros con dirección opcional vacía falla         | El backend devuelve null; validación opcional solo normalizaba cadena vacía. Normalizar null únicamente en campos opcionales                                         | Unitario y edición HTTP real              |
| Versión/contexto se pierde al actualizar respuesta          | Combinar respuesta con contexto de selección, mostrando datos y versión nuevos                                                                                       | Unitario y HTTP sucursal/cliente          |
| Rol operativo sin branch:read no puede seleccionar sucursal | La API permite operar por asignación sin listar directorio. Se admite UUID con validación de formato y autorización real del servidor                                | Unitario + REPORT_VIEWER HTTP             |
| Contraste insuficiente                                      | Textos secundarios y badge por debajo de WCAG AA. Colores ajustados sin excluir reglas axe                                                                           | Axe login y clientes, escritorio/móvil    |
| Riesgo de envíos repetidos                                  | Bloqueo síncrono de formulario/confirmación/carga; pestañas deshabilitadas durante mutación                                                                          | Unitario de doble confirmación            |
| Código de sucursal ambiguo                                  | Nombre y ayuda explican establecimiento SRI de tres dígitos, input numérico conservado como texto                                                                    | Validación A01 rechazada y 001 persistido |
| Segundo ciclo de aceptación analiza JavaScript del reporte  | Artefactos HTML generados excluidos de ESLint/Prettier, como dist y coverage; fuentes/tests siguen incluidos                                                         | Runner repetido                           |
| Runner incompatible con PowerShell 5.1                      | Resolver BackendPath tras parámetros; evaluar comandos nativos por exit code, sin confundir stderr de Docker con fallo                                               | Ejecución Windows PowerShell              |

Errores HTTP no limpian el formulario. La confirmación conserva la intención idempotente
al reintentar datos sin cambios. No se persisten tokens ni intenciones al recargar.

## Matriz de comprobación

Los tres recorridos reales se ejecutan en escritorio y emulación móvil (seis casos).
Las verificaciones API usan HTTP real para comprobar efectos posteriores; no sustituyen
las acciones de formulario especificadas como UI.

| Módulo                   | UI real                                                                    | Efecto/seguridad comprobados                                                               |
| ------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Autenticación            | Login/logout, reload exige login                                           | Refresh rotativo, replay revoca, logout invalida token, HTTP 401                           |
| Empresas/sucursales      | Crear, editar, seleccionar, código 001                                     | GET posterior, versión y nombre; rechazo código ABC; otra empresa oculta clientes          |
| Usuarios/roles           | Crear, asignar rol y sucursal; navegación limitada                         | Membresía sin permiso 403; REPORT_VIEWER sucursal asignada 200/no asignada 403             |
| Clientes                 | Alta, edición, error duplicado, reload                                     | Datos recuperados tras nuevo login; UUID ajeno 404; 409 conserva formulario                |
| Proveedores              | Alta                                                                       | Identificador usado en compra; consulta ajena 404                                          |
| Catálogo                 | Categoría, unidad, impuesto sintético, producto/servicio, edición producto | Precio/nombre/tipo leídos por API; UUID ajeno 404                                          |
| Inventario               | Almacenes, ajuste, transferencia                                           | Stock destino, kardex, stock final; dos salidas concurrentes: una 200 y otra 409           |
| Compras                  | Crear, confirmar, recibir                                                  | RECEIVED y entrada de stock                                                                |
| Comercial                | Cotización → pedido → venta, confirmaciones                                | Documentos persistidos y salida de stock                                                   |
| Pagos                    | Método, parcial, total, reverso                                            | Saldo 13/0/7; replay mismo pago; cambio de payload y sobrepago 409                         |
| Reportes                 | Totales consultados por UI                                                 | Total 20/pagado 13/saldo 7; agrupaciones productos/terceros/impuestos                      |
| SRI offline              | Configurar pruebas, generar, descargar XML                                 | GENERATED, clave 49 dígitos, replay mismo ID, XML ambiente 1, RIDE no autorizado rechazado |
| Auditoría                | Verificación por API                                                       | Evento payment.post persistido                                                             |
| Aislamiento              | Cambio de empresa                                                          | UUID ajeno en clientes, proveedores, productos, stock, documentos, pagos y SRI             |
| Responsive/accesibilidad | Navegación móvil y teclado                                                 | Sin overflow; axe WCAG2 A/AA en login/clientes; tokens ausentes de storage                 |

## Resultados ejecutados

Cierre documental revisado el 18 de octubre. Ejecución real del 16 de octubre, 09:10–09:14
(America/Guayaquil), con Windows PowerShell 5.1.26100.9444, Node 24.18.0 y Docker Linux.
Revisión funcional 9831964a6d7a55be19bc9b46a3ac9ab070151155; backend c50c3f9.

| Verificación                  | Resultado                                                              |
| ----------------------------- | ---------------------------------------------------------------------- |
| Vitest/RTL                    | 31 aprobadas; 0 fallos y 0 omitidas                                    |
| Playwright con mocks          | 20 aprobadas; 0 fallos y 0 omitidas                                    |
| Playwright HTTP real          | 6 aprobadas; 0 fallos y 0 omitidas; escritorio y móvil                 |
| Lint, TypeScript y build      | Exit code 0                                                            |
| Cobertura de líneas           | 80,86 % (376/465); anterior 52,71 %                                    |
| Cobertura de ramas            | 74,68 % (416/557)                                                      |
| Sentencias / funciones        | 79,09 % / 80,64 %                                                      |
| Regeneración OpenAPI          | Sin diferencias semánticas                                             |
| npm audit (16 de octubre)     | 0 vulnerabilidades reportadas                                          |
| Preflight con puertos iguales | Rechazo antes de mutaciones Docker; cleanup NOT_NEEDED                 |
| Runner Windows completo       | PASSED, nueve etapas con exit code 0                                   |
| Limpieza                      | COMPLETED; contenedores, volumen, red e imagen del proyecto eliminados |

Evidencia: acceptance-results/00afda9c270f4b929d151801cd2cf403/summary.json,
playwright.json, junit.xml, playwright-report/index.html y logs de cada etapa.
La ejecución usó -SkipInstall porque las dependencias y Chromium ya estaban instalados.
CI sí ejecutó npm ci e instalación de Chromium. No se deshabilitaron pruebas ni reglas
axe para lograr aprobación. Los fallos previos de edición/contraste se corrigieron y
se volvió a ejecutar el conjunto completo.

summary registra frontendDirty=true por documentación pendiente de commit; el código
funcional está en 9831964. BackendDirty=true corresponde a dos logs de crash ya existentes
sin seguimiento; no se cambió el código ni la base de desarrollo del backend.
El 18 de octubre Docker estaba detenido: se verificaron los reportes de limpieza del
16, sin afirmar una nueva ejecución ni una inspección en vivo exitosa del daemon.

CI de código: [Frontend quality #7](https://github.com/Haroldhv4/facturacion-frontend/actions/runs/38913678946),
conclusión success para 9831964: instalación, contratos, lint, tipos, cobertura, build,
npm audit y E2E aprobados. El workflow separado Real ERP acceptance no se ejecutó en
GitHub: necesita acceso de lectura al backend privado y disponibilidad del workflow
manual en Actions. La evidencia HTTP real de esta entrega es la ejecución local Windows.

Commits: d90ca76 (correcciones UX y regresiones), 9831964 (runner, Docker, suites y
accesibilidad); el cierre documental posterior no cambia comportamiento. PR #1 abierto,
sin fusionar; la rama main no se modifica.

## Escenarios no probados y límites

- Firma desde navegador con PKCS12, red SRI, autorización oficial, RIDE autorizado y datos
  tributarios reales: excluidos deliberadamente. XML generado offline sí se comprueba.
- La renovación HTTP se prueba directamente contra la API; el vencimiento natural de diez
  minutos dentro del navegador no se espera en esta suite. Serialización/reintento automático
  del cliente cubiertos por unitarias y E2E interceptados.
- No todas las 80 operaciones tienen un recorrido UI real individual: invitaciones,
  todas las direcciones, cada combinación de revocación, baja/reactivación y edición de
  proveedor permanecen fuera de esta matriz. Recuperación empresarial cubierta en Vitest.
- No se ejecuta aquí la suite Java completa ni se suma su cobertura a la de frontend.
- No cubre pruebas de carga, crash recovery PostgreSQL, alta disponibilidad, recuperación
  de backup, todos los conflictos de numeración ni concurrencia distribuida.
- Chromium emula móvil; no se probó Safari/WebKit/Firefox ni dispositivos físicos.
- axe y teclado no certifican WCAG: lectores de pantalla y todas las pantallas/temas requieren
  revisión adicional. No se declara pentest ni certificación tributaria.
- Backend sin directorio de asignaciones: roles restringidos necesitan conocer el UUID de
  sucursal. Un selector autorizado requiere ampliar el contrato backend.
- Bundle principal supera 500 kB; división de código sigue pendiente.
- Intención idempotente vive en pantalla: consultar historial antes de repetir tras reload.

## Evidencia y reproducción

Ver [ACCEPTANCE-FULL.md](ACCEPTANCE-FULL.md). Reportes por UUID permanecen locales,
ignorados por Git. Capturas/trazas de fallos usan solo cuentas y datos sintéticos; pueden
contener tokens efímeros. CI publica artefactos restringidos por siete días.
