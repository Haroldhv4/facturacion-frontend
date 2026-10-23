# Matriz de integración

Backend: c50c3f99a00fe1d48f931d255d356355b720e445. Generada del contrato normalizado; permisos auditados en src/modules.ts y servicios Java. Los UUID son recursos del contexto seleccionado.

| Pantalla                                  | Método | Endpoint                                                                        | Esquema de entrada      |
| ----------------------------------------- | ------ | ------------------------------------------------------------------------------- | ----------------------- |
| Cuenta / contexto                         | PUT    | `/api/v1/me/password`                                                           | Password                |
| Proveedores                               | GET    | `/api/v1/companies/{company}/suppliers/{id}`                                    | —                       |
| Proveedores                               | PUT    | `/api/v1/companies/{company}/suppliers/{id}`                                    | Request                 |
| SRI                                       | PUT    | `/api/v1/companies/{company}/sri/certificate`                                   | multipart file/password |
| SRI                                       | PUT    | `/api/v1/companies/{company}/sri/branches/{branch}/configuration`               | Config                  |
| Usuarios / roles                          | PUT    | `/api/v1/companies/{company}/members/{user}/roles`                              | RoleRequest             |
| Usuarios / roles                          | PUT    | `/api/v1/companies/{company}/members/{user}/branches/{branch}`                  | —                       |
| Usuarios / roles                          | DELETE | `/api/v1/companies/{company}/members/{user}/branches/{branch}`                  | —                       |
| Clientes / direcciones                    | GET    | `/api/v1/companies/{company}/customers/{id}`                                    | —                       |
| Clientes / direcciones                    | PUT    | `/api/v1/companies/{company}/customers/{id}`                                    | CustomerRequest         |
| Clientes / direcciones                    | PUT    | `/api/v1/companies/{company}/customers/{customer}/addresses/{id}`               | AddressRequest          |
| Catálogo                                  | GET    | `/api/v1/companies/{company}/catalog/products/{id}`                             | —                       |
| Catálogo                                  | PUT    | `/api/v1/companies/{company}/catalog/products/{id}`                             | ProductRequest          |
| Catálogo                                  | PUT    | `/api/v1/companies/{company}/catalog/lookups/{kind}/{id}`                       | LookupRequest           |
| Empresa / sucursales                      | GET    | `/api/v1/companies/{companyId}`                                                 | —                       |
| Empresa / sucursales                      | PUT    | `/api/v1/companies/{companyId}`                                                 | CompanyUpdate           |
| Empresa / sucursales                      | PUT    | `/api/v1/companies/{companyId}/branches/{branch}`                               | BranchUpdate            |
| Usuarios / roles                          | POST   | `/api/v1/users`                                                                 | UserCreateRequest       |
| Cuenta / contexto                         | POST   | `/api/v1/me/invitations/{id}/accept`                                            | —                       |
| Empresa / sucursales                      | POST   | `/api/v1/companies`                                                             | CompanyCreateRequest    |
| Proveedores                               | GET    | `/api/v1/companies/{company}/suppliers`                                         | —                       |
| Proveedores                               | POST   | `/api/v1/companies/{company}/suppliers`                                         | Request                 |
| SRI                                       | GET    | `/api/v1/companies/{company}/sri/invoices`                                      | —                       |
| SRI                                       | POST   | `/api/v1/companies/{company}/sri/invoices`                                      | Issue                   |
| SRI                                       | POST   | `/api/v1/companies/{company}/sri/invoices/{id}/process`                         | —                       |
| Pagos                                     | POST   | `/api/v1/companies/{company}/payments/{id}/void`                                | VoidPayment             |
| Pagos                                     | GET    | `/api/v1/companies/{company}/payments/methods`                                  | —                       |
| Pagos                                     | POST   | `/api/v1/companies/{company}/payments/methods`                                  | MethodRequest           |
| Pagos                                     | GET    | `/api/v1/companies/{company}/payments/documents/{document}`                     | —                       |
| Pagos                                     | POST   | `/api/v1/companies/{company}/payments/documents/{document}`                     | Pay                     |
| Usuarios / roles                          | POST   | `/api/v1/companies/{company}/invitations`                                       | InvitationRequest       |
| Inventario                                | GET    | `/api/v1/companies/{company}/inventory/warehouses`                              | —                       |
| Inventario                                | POST   | `/api/v1/companies/{company}/inventory/warehouses`                              | WarehouseRequest        |
| Inventario                                | POST   | `/api/v1/companies/{company}/inventory/warehouses/{warehouse}/adjustments`      | Adjustment              |
| Inventario                                | POST   | `/api/v1/companies/{company}/inventory/transfers`                               | Transfer                |
| Compras / cotizaciones / pedidos / ventas | GET    | `/api/v1/companies/{company}/documents`                                         | —                       |
| Compras / cotizaciones / pedidos / ventas | POST   | `/api/v1/companies/{company}/documents`                                         | Create                  |
| Compras / cotizaciones / pedidos / ventas | POST   | `/api/v1/companies/{company}/documents/{id}/receipts`                           | Receive                 |
| Compras / cotizaciones / pedidos / ventas | POST   | `/api/v1/companies/{company}/documents/{id}/convert`                            | Conversion              |
| Compras / cotizaciones / pedidos / ventas | POST   | `/api/v1/companies/{company}/documents/{id}/confirm`                            | Action                  |
| Compras / cotizaciones / pedidos / ventas | POST   | `/api/v1/companies/{company}/documents/{id}/cancel`                             | Action                  |
| Clientes / direcciones                    | GET    | `/api/v1/companies/{company}/customers`                                         | —                       |
| Clientes / direcciones                    | POST   | `/api/v1/companies/{company}/customers`                                         | CustomerRequest         |
| Clientes / direcciones                    | GET    | `/api/v1/companies/{company}/customers/{customer}/addresses`                    | —                       |
| Clientes / direcciones                    | POST   | `/api/v1/companies/{company}/customers/{customer}/addresses`                    | AddressRequest          |
| Catálogo                                  | GET    | `/api/v1/companies/{company}/catalog/tax-rates`                                 | —                       |
| Catálogo                                  | POST   | `/api/v1/companies/{company}/catalog/tax-rates`                                 | TaxRequest              |
| Catálogo                                  | GET    | `/api/v1/companies/{company}/catalog/products`                                  | —                       |
| Catálogo                                  | POST   | `/api/v1/companies/{company}/catalog/products`                                  | ProductRequest          |
| Catálogo                                  | GET    | `/api/v1/companies/{company}/catalog/lookups/{kind}`                            | —                       |
| Catálogo                                  | POST   | `/api/v1/companies/{company}/catalog/lookups/{kind}`                            | LookupRequest           |
| Empresa / sucursales                      | GET    | `/api/v1/companies/{companyId}/branches`                                        | —                       |
| Empresa / sucursales                      | POST   | `/api/v1/companies/{companyId}/branches`                                        | BranchCreateRequest     |
| Autenticación                             | POST   | `/api/v1/auth/refresh`                                                          | Refresh                 |
| Autenticación                             | POST   | `/api/v1/auth/logout`                                                           | —                       |
| Autenticación                             | POST   | `/api/v1/auth/login`                                                            | Login                   |
| Cuenta / contexto                         | GET    | `/api/v1/me/sessions`                                                           | —                       |
| Cuenta / contexto                         | DELETE | `/api/v1/me/sessions`                                                           | —                       |
| Cuenta / contexto                         | GET    | `/api/v1/me/invitations`                                                        | —                       |
| Cuenta / contexto                         | GET    | `/api/v1/me/companies`                                                          | —                       |
| SRI                                       | GET    | `/api/v1/companies/{company}/sri/invoices/{id}`                                 | —                       |
| SRI                                       | GET    | `/api/v1/companies/{company}/sri/invoices/{id}/ride`                            | —                       |
| SRI                                       | GET    | `/api/v1/companies/{company}/sri/invoices/{id}/artifacts/{type}`                | —                       |
| Usuarios / roles                          | GET    | `/api/v1/companies/{company}/roles`                                             | —                       |
| Reportes                                  | GET    | `/api/v1/companies/{company}/reports/totals`                                    | —                       |
| Reportes                                  | GET    | `/api/v1/companies/{company}/reports/taxes`                                     | —                       |
| Reportes                                  | GET    | `/api/v1/companies/{company}/reports/products`                                  | —                       |
| Reportes                                  | GET    | `/api/v1/companies/{company}/reports/parties`                                   | —                       |
| Inventario                                | GET    | `/api/v1/companies/{company}/reports/inventory`                                 | —                       |
| Usuarios / roles                          | GET    | `/api/v1/companies/{company}/members`                                           | —                       |
| Inventario                                | GET    | `/api/v1/companies/{company}/inventory/warehouses/{warehouse}/stock`            | —                       |
| Inventario                                | GET    | `/api/v1/companies/{company}/inventory/warehouses/{warehouse}/kardex/{product}` | —                       |
| Compras / cotizaciones / pedidos / ventas | GET    | `/api/v1/companies/{company}/documents/{id}`                                    | —                       |
| Catálogo                                  | GET    | `/api/v1/companies/{company}/catalog/products/{id}/prices`                      | —                       |
| Auditoría                                 | GET    | `/api/v1/companies/{company}/audit`                                             | —                       |
| Empresa / sucursales                      | GET    | `/api/v1/companies/{companyId}/settings`                                        | —                       |
| Cuenta / contexto                         | DELETE | `/api/v1/me/sessions/{id}`                                                      | —                       |
| Usuarios / roles                          | DELETE | `/api/v1/companies/{company}/members/{user}`                                    | —                       |
| Usuarios / roles                          | DELETE | `/api/v1/companies/{company}/members/{user}/roles/{code}`                       | —                       |
| Usuarios / roles                          | DELETE | `/api/v1/companies/{company}/invitations/{id}`                                  | —                       |

62 rutas; 80 operaciones. Login/refresh/logout y me/companies viven en el shell/cliente. Las demás operaciones están registradas en los módulos.

No existen endpoints de recuperación por correo; no se inventan. Listas con page=0 y size=20, máximo backend 100. Consultas de reportes necesitan branchId/kind/from/to. Mutaciones con requestId conservan clave durante reintentos. Errores 400/401/403/404/409 se presentan sin convertirlos en resultados exitosos.

## Extensión SRI V20 y consola Sprint 8

El contrato base en la matriz anterior corresponde al snapshot histórico
del backend; las siguientes rutas adicionales se sincronizaron con
`facturacion-backend`, rama `feat/certification-local-wizard`.
No declara homologación SRI:

| UI / función | Método | Ruta | Permiso |
| --- | --- | --- | --- |
| Estado de certificado | GET | `/api/v1/companies/{company}/sri/certificate/status` | sri:configure |
| Configuración fiscal de sucursal | GET | `/api/v1/companies/{company}/sri/branches/{branch}/configuration` | sri:read |
| Firmar factura existente | POST | `/api/v1/companies/{company}/sri/invoices/{id}/sign` | sri:write |
| Consultar autorización | POST | `/api/v1/companies/{company}/sri/invoices/{id}/authorization-query` | sri:write |
| Metadatos de autorización | GET | `/api/v1/companies/{company}/sri/invoices/{id}/processing` | sri:read |
| Intentos de procesamiento | GET | `/api/v1/companies/{company}/sri/invoices/{id}/attempts` | sri:read |
| RIDE PDF autorizado | GET | `/api/v1/companies/{company}/sri/invoices/{id}/ride.pdf` | sri:read |

`process` continúa existiendo en backend, pero en frontend solo se
presenta mediante la consola segura con habilitación opt-in en pruebas.
La estructura `Config` ahora exige `fiscalProfile` y
`fiscalValidFrom`. Los artefactos `GENERATED`, `SIGNED` y
`AUTHORIZATION` usan la ruta previa y controles por estado.
