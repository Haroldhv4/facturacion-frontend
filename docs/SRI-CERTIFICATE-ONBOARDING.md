# Firma electrónica: carga única por empresa

## Experiencia de Actúa

En **Facturación SRI → Cargar certificado**, el administrador autorizado puede
seleccionar un archivo `.p12` / `.pfx` y escribir su contraseña **una sola vez**.
El frontend envía un multipart autenticado al backend. Los archivos y contraseñas
no se guardan en localStorage, cookies, parámetros de URL ni estado persistente.

Al volver, Actúa consulta `GET /api/v1/companies/{company}/sri/certificate/status`,
que devuelve únicamente `{ "configured": boolean }` (sin nombre, RUC, contraseña
ni certificado). Si está configurado, la carga permanece bloqueada salvo que el
administrador marque expresamente la casilla de reemplazo.

Este estado es una existencia técnica, **no confirma** confianza de la entidad
certificadora, revocación, representación legal, habilitación del RUC ni
autorización SRI.

## Compatibilidad y controles

- Depende del backend en el PR `feat/certification-local-wizard`, que añade el
  endpoint de consulta y pruebas de permisos. **No usar con una versión antigua**
  del backend; el formulario bloquea la carga si no puede consultar el estado.
- Subida con `PUT /api/v1/companies/{company}/sri/certificate`,
  `multipart/form-data` (campos `file` y `password`).
- Tamaño máximo 1 MB y formato .p12/.pfx validado también en backend.
- Requiere el permiso empresarial `sri:configure`. Un `SRI_OPERATOR` con
  solo `sri:write` no puede subir, reemplazar ni consultar el estado privado.
- Solo se permite HTTPS o HTTP cuando **la página se sirve desde
  localhost/127.0.0.1**; el backend también debe estar limitado al loopback.
  En desarrollo con dos puertos locales, configurar expresamente el origen
  permitido por CORS, sin abrir `*`. En producción, exigir HTTPS extremo a extremo.
- La contraseña solo se introduce durante la importación/renovación; no se pide
  para cada factura. El backend conserva el PKCS12 y su contraseña cifrados por
  empresa usando AES-GCM y una clave externa al repositorio.
- Reemplazar el certificado requiere una confirmación explícita. Las facturas
  ya firmadas deben preservar su XML firmado y certificado original de evidencia;
  no re-firmarlas por rotación.

## Verificación pendiente

Las pruebas React/Vitest específicas de esta función están incluidas en
`src/Certificate.test.tsx`, pero **todavía no se han ejecutado en Windows**.
Antes de fusionar, realizar `npm ci`, `npm run typecheck`, `npm run lint`,
`npm test`, `npm run build`, e integración real con backend actualizado.
No utilizar certificados legítimos en CI; probar solo con PKCS12 sintéticos
en instancias desechables. La primera firma/solicitud oficial SRI será ejecutada
separadamente por el propietario.

Este frontend no decide tarifas, régimen ni ambiente por inferencia. La primera
configuración de empresa y establecimiento continúa siendo necesaria; las
siguientes facturas reutilizan el perfil fiscal, las tarifas configuradas y
el certificado guardado.
