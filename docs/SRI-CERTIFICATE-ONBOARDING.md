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

## Consola SRI para comprobantes existentes — Sprint 8

En **Facturación SRI → Firma y seguimiento SRI**, ingresar el UUID
de la factura **existente** (no la clave de acceso) y abrir. Se muestran
estado, ambiente, secuencia, clave, intentos y los últimos diagnósticos
locales. Las acciones de lectura no contactan recepción SRI. `GENERATED`
puede descargarse como XML; `SIGNED` después de la firma local;
`AUTHORIZATION` y RIDE PDF únicamente para `AUTHORIZED`.

`Firmar XML localmente` no remite SOAP. Si falta certificado vigente
o se intenta usar un comprobante de otra sucursal o producción, la
interfaz bloquea la operación, sin sustituir la validación definitiva
del backend. La clave/contraseña del certificado no se guarda en el
navegador. Una respuesta de error PKCS12 con encabezado permitido
`CERTIFICATE_VALIDITY` se traduce a un mensaje comprensible, sin
exponer contenido de respuesta, clave privada ni datos del titular.

Las banderas `VITE_ENABLE_SRI_TEST_NETWORK` y
`VITE_ENABLE_SRI_TEST_SUBMIT` son `false` por defecto. La primera
habilita únicamente las **consultas explícitas** a autorización SRI;
la segunda requiere ambas `true` y habilita el formulario de
transmisión supervisada. El operador debe confirmar cada factura con
su clave de acceso completa. Los intentos previos de procesamiento
bloquean la primera transmisión por UI; atender el estado en el
backend en vez de reemitir ni duplicar la clave. La barrera SRI del
backend, incluida producción deshabilitada, sigue siendo independiente.

**No se ha autorizado un comprobante con datos reales.** El PKCS12
presentado en el ambiente del propietario caducó en 2025; el backend
respondió correctamente con `CERTIFICATE_VALIDITY`. Corresponde
obtener uno vigente del titular, verificar representación legal y
revisar los datos tributarios del XML antes de cualquier firma oficial.
Nunca alterar el reloj, saltar vigencia ni incluir claves en repositorio.

