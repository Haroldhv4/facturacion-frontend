# Actúa — Frontend ERP Ecuador

Frontend React/TypeScript para el backend privado `Haroldhv4/facturacion-backend`. Interfaz en español, multiempresa/multisucursal, USD, modo claro/oscuro y consultas reales. Los datos de prueba viven exclusivamente en las suites.

**Entrega de desarrollo, no aceptación productiva.** El backend requiere configuración y una aceptación HTTP pendiente en una instancia propia. No se afirma homologación SRI.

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

GitHub Actions reproduce estos controles y publica evidencias. Los E2E usan HTTP interceptado; no sustituyen pruebas con PostgreSQL/Spring ni SRI.

## Documentación

- [Instalación y aceptación HTTP](docs/INSTALL.md)
- [Arquitectura, decisiones y diferencias contractuales](docs/ARCHITECTURE.md)
- [Matriz pantalla–endpoint](docs/INTEGRATION-MATRIX.md)
- [Backlog y sprints](docs/SPRINTS.md)
- [Manual de usuario](docs/USER-GUIDE.md)
- [Aceptación y limitaciones](docs/ACCEPTANCE.md)

## Seguridad

Tokens solo en memoria; recargar requiere iniciar sesión. Refresh serializado, cachés por contexto y mutaciones idempotentes según API. La autorización definitiva reside en el backend. No incorporar secretos en variables VITE. Certificados se transmiten por HTTPS sin persistencia local.
