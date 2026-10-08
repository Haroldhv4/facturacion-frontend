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

## Aceptación HTTP real pendiente

El archivo del backend se llama `compose.yml`. Sigue su README, usa un nombre de proyecto Compose, volumen y puertos nuevos (por ejemplo API 18080 y DB 55432) para no tocar datos existentes. Crea credenciales temporales fuera de Git mediante entrada segura. Habilita bootstrap solo para la primera identidad y retíralo después. Configura CORS para el frontend y `VITE_API_URL=http://localhost:18080`.

Ejecuta los scripts de aceptación del backend y valida en el frontend: empresa/sucursal, roles de escritura y lectura, clientes/proveedores, catálogo, ajustes, compra/confirmación/recepción, venta/confirmación/pago, filtros, cambio de contexto, refresh, conflictos y logout. SRI debe permanecer en pruebas con red y producción desactivadas salvo una aceptación externa expresamente preparada. Nunca uses certificados ni datos tributarios reales en estas pruebas.

Los E2E entregados interceptan HTTP intencionalmente. Aprobarlos no demuestra persistencia PostgreSQL, reglas Spring, CORS real, XML firmado ni aceptación SRI. No se encontró Docker ni PostgreSQL local en el entorno de esta entrega; no se alteró una instalación existente.
