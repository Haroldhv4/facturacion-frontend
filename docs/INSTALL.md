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

## Regenerar contratos

Actualiza el export original solo tras auditar el cambio del backend. Ejecuta `npm run generate`; revisa el diff, las correcciones locales y la matriz. CI exige que la regeneración no deje diferencias. No reemplazar a ciegas los DTO normalizados mientras siga existiendo la colisión Request.

## Aceptación HTTP integral

Ejecuta desde el frontend:

    .\scripts\acceptance-full.ps1 -BackendPath ..\facturacion-backend

El script no reutiliza el Compose ni el volumen de desarrollo. Genera proyecto,
credenciales y puertos propios; ejecuta las tres suites y limpia su proyecto incluso
ante fallos. Requisitos, variables, evidencias y limitaciones:
[ACCEPTANCE-FULL.md](ACCEPTANCE-FULL.md).
