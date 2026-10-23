# Instalación

Requisitos: Node.js 24, npm, Git. El frontend no necesita Java ni Docker para compilar. Para aceptación HTTP del backend se requiere JDK 25 o su imagen Docker, Docker Linux y PostgreSQL según el README del backend.

```sh
git clone https://github.com/Haroldhv4/facturacion-frontend.git
cd facturacion-frontend
git checkout feat/erp-frontend
npm ci
```

Copia `.env.example` a `.env.local` y configura `VITE_API_URL=http://localhost:8080` (sin barra final ni /api/v1). Nunca agregues claves, tokens ni contraseñas a variables VITE. En el backend configura `APP_CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173` según el origen utilizado.

```sh
npm run dev
npm run lint
npm run typecheck
npm run coverage
npx playwright install chromium
npm run e2e
npm run build
```

En PowerShell, usa `npm.cmd`/`npx.cmd` si las políticas de ejecución bloquean los wrappers ps1. Para producción sirve `dist/` con HTTPS y fallback a `index.html` para rutas SPA. La URL API se fija al compilar. Configura TLS, CORS por origen exacto y cabeceras CSP según tu dominio/API. No se publica un servidor de desarrollo.

## Login local en la instalación persistente de certificación

Si Docker ejecuta `facturacion-certification-local-backend-1` y la API
responde `UP` en `http://localhost:18081/actuator/health`, el
frontend **no debe** apuntar al puerto `8080` de otras instalaciones
Compose. Usar un archivo **local y no versionado** `.env.local`
en la raíz de `facturacion-frontend` con:

```dotenv
VITE_API_URL=http://localhost:18081
VITE_ENABLE_SRI_TEST_NETWORK=false
VITE_ENABLE_SRI_TEST_SUBMIT=false
```

Reiniciar Vite tras modificar `.env.local`: `npm run dev`.
Abrir `http://127.0.0.1:5173` o `http://localhost:5173`;
el origen real del navegador debe estar permitido exactamente en
`APP_CORS_ALLOWED_ORIGINS` del backend. El script
`certification-environment.ps1 -Action Start` de la rama de
certificación incorpora ambos orígenes de desarrollo, limitados a
loopback. Este script **mantiene**
`SRI_NETWORK_ENABLED=false`, `SRI_PRODUCTION_ENABLED=false` y
`SRI_WORKER_ENABLED=false` si se ejecuta sin switches de red.

La cuenta de acceso será la creada en la **base de certificación**,
no las cuentas de proyectos Docker separados
(`facturacion-revision`, `facturacion-backend`). Si los scripts
de certificación autentican y el formulario responde `Invalid
credentials`, comprobar en herramientas del navegador (F12 →
Red/Network) que `POST /api/v1/auth/login` vaya al puerto `18081`,
sin publicar cuerpos, contraseñas ni tokens. No crear cuentas duplicadas,
no limpiar volúmenes y no reactivar la red SRI para solucionar login.

## Regenerar contratos

Actualiza el export original solo tras auditar el cambio del backend. Ejecuta `npm run generate`; revisa el diff, las correcciones locales y la matriz. CI exige que la regeneración no deje diferencias. No reemplazar a ciegas los DTO normalizados mientras siga existiendo la colisión Request.

## Aceptación HTTP integral

Ejecuta desde el frontend:

    .\scripts\acceptance-full.ps1 -BackendPath ..\facturacion-backend

El script no reutiliza el Compose ni el volumen de desarrollo. Genera proyecto,
credenciales y puertos propios; ejecuta las tres suites y limpia su proyecto incluso
ante fallos. Requisitos, variables, evidencias y limitaciones:
[ACCEPTANCE-FULL.md](ACCEPTANCE-FULL.md).
