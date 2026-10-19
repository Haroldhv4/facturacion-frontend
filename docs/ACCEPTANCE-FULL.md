# Aceptación integral reproducible en Windows 11

Esta suite prueba el frontend del PR #1 contra Spring y PostgreSQL reales. No fusiona el
PR, no certifica producción y nunca habilita red, worker ni producción SRI.

## Requisitos

- Windows 11, PowerShell 5.1 o 7, Git, Node.js 24/npm disponibles en PATH.
- Docker Desktop iniciado con contenedores Linux y Docker Compose.
- Acceso de lectura a ambos repositorios privados y acceso para descargar dependencias
  npm/Maven e imágenes. No se requieren JDK ni PostgreSQL instalados en Windows.
- RAM/disco suficientes para construir la imagen Java y ejecutar Chromium.
- Checkouts del frontend y backend. El backend no se modifica.

## Ejecutar

En PowerShell, desde facturacion-frontend:

```powershell
git switch feat/erp-frontend
git pull --ff-only
.\scripts\acceptance-full.ps1 -BackendPath ..\facturacion-backend
```

El script instala dependencias con npm ci y Chromium. Para repetir con dependencias ya
instaladas: agregar -SkipInstall. Puertos libres se eligen automáticamente; se pueden
fijar con -ApiPort 18091 -FrontendPort 15173. Un puerto ocupado provoca fallo; no se mata
el proceso que lo ocupa. No se reutiliza un servidor Vite existente.

El script ejecuta lint, tipos (también los archivos E2E), cobertura, build y E2E con mocks,
construye/inicia backend+PostgreSQL y ejecuta E2E reales de escritorio y móvil. Un fallo
detiene la aceptación y queda registrado. Las migraciones Flyway se aplican al volumen
vacío al iniciar backend. La suite Java completa no se ejecuta aquí: usar el wrapper
del backend para esa verificación independiente.

## Aislamiento y limpieza

scripts/compose.acceptance.yml es independiente del Compose de desarrollo. El proyecto
erp-full-<UUID> posee su propio volumen, red e imagen; PostgreSQL no publica puertos.
La API se expone solo en loopback. No se aceptan URLs de bases existentes, certificados
ni claves de producción. Se generan contraseñas efímeras; el Compose fija los tres
interruptores SRI en false y no recibe una clave de certificados.

finally elimina únicamente el proyecto generado con ese archivo Compose, sus volúmenes
e imagen local. No usa prune ni enumera otras bases. Restaura las variables de entorno
que cambió. Si se cierra forzosamente PowerShell, finalmente puede no ejecutarse: revisar
el UUID en summary.json y limpiar solo ese proyecto con el mismo Compose. No ejecutar
comandos de borrado sobre un nombre de proyecto de desarrollo.

## Informes

Cada ejecución crea acceptance-results/<UUID>/summary.json, códigos de salida por etapa,
logs de compilación/Compose y limpieza. Tras iniciar Playwright real incluye:

- playwright-report/index.html: reporte navegable.
- playwright.json y junit.xml: resultados estructurados.
- test-results/: trazas, capturas y vídeo conservados ante fallos.

```powershell
npx.cmd playwright show-report acceptance-results/UUID/playwright-report
npx.cmd playwright show-trace acceptance-results/UUID/test-results/RUTA/trace.zip
```

Una traza puede contener tokens efímeros y payloads sintéticos. No publicar artefactos
abiertamente; la CI los retiene siete días. Nunca ejecutar esta suite contra datos reales.
Los informes permanecen ignorados por Git. No interpretar un informe histórico como la
validación de una revisión posterior; summary identifica commits de ambos repositorios.

## Separación de suites

| Comando                    | Transporte                     | Finalidad                                        |
| -------------------------- | ------------------------------ | ------------------------------------------------ |
| npm run coverage           | fetch controlado en Vitest/RTL | Formularios, permisos, sesión, caché, errores    |
| npm run e2e                | Interceptado en e2e/           | Regresión UI, respuesta perdida, teclado y axe   |
| script acceptance-full.ps1 | HTTP real en e2e-real/         | Efectos persistidos, transacciones y aislamiento |

No hay page.route/fulfill en e2e-real. Sus helpers usan APIRequestContext para preparar
datos y verificar efectos; las operaciones principales se ejecutan mediante formularios.
El usuario vuelve a iniciar sesión tras recargar porque los tokens solo viven en memoria.

## Variables gestionadas por el script

ACCEPTANCE_BACKEND_CONTEXT, ACCEPTANCE_API_PORT, ACCEPTANCE_API_URL,
ACCEPTANCE_FRONTEND_URL, ACCEPTANCE_RESULTS, ACCEPTANCE_DB_PASSWORD,
ACCEPTANCE_PASSWORD y MOCK_FRONTEND_URL son temporales. VITE_API_URL recibe únicamente
la URL pública de la API; nunca secretos. No copiar estas variables a .env.local.
El script no lee ni reescribe ese archivo y las variables del proceso tienen prioridad.

## CI

quality sigue ejecutando pruebas locales/mocks, accesibilidad y tipos. El workflow manual
Real ERP acceptance reproduce la suite con Docker en Ubuntu/pwsh y permite fijar el
commit backend. Requiere BACKEND_READ_TOKEN de lectura para el repositorio privado;
no se incluye ni crea un token. No se interpreta ausencia de ese secreto como aprobación.
La ejecución Windows local es la referencia del procedimiento solicitado.

## Alcance y límites

Ver AUDIT-FUNCTIONAL-2026-10-16.md para resultados, defectos y matriz. La firma PKCS12,
transmisión/autorización oficial, RIDE autorizado y certificados quedan fuera de esta
aceptación frontend offline. No se envían comprobantes externos. axe y Chromium móvil
no equivalen a auditoría WCAG manual ni a dispositivos iOS reales.
