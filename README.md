# Actúa — Frontend ERP Ecuador

Frontend React/TypeScript para el backend privado `Haroldhv4/facturacion-backend`. Interfaz en español, multiempresa/multisucursal, USD, modo claro/oscuro y consultas reales. Los datos de prueba viven exclusivamente en las suites.

**Entrega de desarrollo, no aceptación productiva.** La aceptación HTTP automatizada usa una instancia desechable propia de backend/PostgreSQL. No se afirma homologación SRI.

## Iniciar

Node 24. Copia `.env.example` a `.env.local`, configura `VITE_API_URL` y el origen CORS en el backend.

```sh
npm ci
npm run dev
```

## Calidad

```sh
npm run generate
npm run lint
npm run typecheck
npm run coverage
npx playwright install chromium
npm run e2e
npm run build
```

GitHub Actions reproduce estos controles y publica evidencias. npm run e2e mantiene
HTTP interceptado. La suite HTTP real está separada y usa Docker con PostgreSQL:

    .\scripts\acceptance-full.ps1 -BackendPath ..\facturacion-backend

Ver [aceptación integral Windows](docs/ACCEPTANCE-FULL.md) y
[auditoría funcional, matriz y resultados](docs/AUDIT-FUNCTIONAL-2026-10-16.md).
No utiliza SRI externo ni certificados reales.

## Documentación

- [Instalación y aceptación HTTP](docs/INSTALL.md)
- [Arquitectura, decisiones y diferencias contractuales](docs/ARCHITECTURE.md)
- [Matriz pantalla–endpoint](docs/INTEGRATION-MATRIX.md)
- [Backlog y sprints](docs/SPRINTS.md)
- [Manual de usuario](docs/USER-GUIDE.md)
- [Aceptación y limitaciones](docs/ACCEPTANCE.md)

## Seguridad

Tokens solo en memoria; recargar requiere iniciar sesión. Refresh serializado, cachés por contexto y mutaciones idempotentes según API. La autorización definitiva reside en el backend. No incorporar secretos en variables VITE. Certificados se transmiten por HTTPS sin persistencia local.
