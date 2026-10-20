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

## Consola de facturación electrónica SRI (en desarrollo)

La sección **Facturación SRI → Firma y seguimiento SRI** permite consultar
una factura ya generada, firmarla en el backend sin conexión oficial,
consultar el estado, intentos y descarga de XML generado/firmado. El
XML autorizado y el RIDE PDF solo se habilitan cuando el backend confirma
`AUTHORIZED`. Trabaja siempre con el `InvoiceId` existente y respeta
empresa y sucursal seleccionadas. No genera una segunda secuencia al
revisar un comprobante. La contraseña PKCS12 se solicita solo durante la
carga inicial o rotación autorizada.

**Seguridad:** el frontend bloquea por defecto las llamadas externas al SRI
y la preparación de comprobantes en producción. Habilitar
`VITE_ENABLE_SRI_TEST_NETWORK=true` permite consultas de autorización
**solo en pruebas**; `VITE_ENABLE_SRI_TEST_SUBMIT=true`, además de la
anterior, habilita el formulario de transmisión manual y exige un texto de
confirmación con la clave completa y verificación fiscal explícita.
Estas banderas **no habilitan redes ni producción en el backend**.
Se requiere activar por separado el entorno backend de certificación de
pruebas, permisos, titularidad, configuración fiscal y certificado vigente.
Nunca utilizar certificados reales en CI ni alterar la vigencia.

Ejemplo para conectar el frontend local a la instalación persistente de
certificación (solo una sesión de desarrollo controlada):

```dotenv
VITE_API_URL=http://localhost:18081
VITE_ENABLE_SRI_TEST_NETWORK=false
VITE_ENABLE_SRI_TEST_SUBMIT=false
```

La API de configuración fiscal incluye `fiscalProfile`,
`fiscalValidFrom` y `fiscalValidTo` opcional, alineados al backend V20.
Los tipos de OpenAPI se actualizan mediante `npm run generate`.
Revisar [Sprint 8](docs/SPRINTS.md) y
[operación SRI segura](docs/SRI-CERTIFICATE-ONBOARDING.md).

**Limitación real:** este incremento no significa un frontend
completamente certificado ni habilita producción. Falta aceptación
manual de todas las pantallas y homologación oficial del SRI.
