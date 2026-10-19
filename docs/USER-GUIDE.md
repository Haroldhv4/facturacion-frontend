# Manual de usuario

1. Inicia sesión con una cuenta existente. Si recargas la página debes volver a autenticarte. La recuperación por correo no está soportada por el backend.
2. Selecciona empresa y sucursal en la barra superior. Los permisos determinan los módulos y acciones disponibles. Un 403 puede indicar falta de asignación a la sucursal: solicita al administrador revisar permisos.
3. Crea la empresa desde Empresa y sucursales si aún no tienes una. Vuelve a seleccionar el contexto recién creado. Configura sucursales y usuarios/roles, luego categorías, unidades, impuestos y productos.
4. En cada módulo, elige la operación, completa filtros y pulsa Consultar. Usa paginación. Seleccionar conserva el identificador y versión para detalle/edición. Si hay un conflicto 409, consulta nuevamente antes de editar.
5. Los campos relacionados muestran sugerencias al enfocarlos cuando tu rol permite consultar el recurso. También admiten su UUID, obtenido de la tabla correspondiente. Los permisos del backend siguen siendo obligatorios.
6. Documentos: crea PURCHASE, QUOTE, ORDER o SALE. Agrega productos, cantidades, precio y descuento; revisa y confirma la creación. Consulta el documento creado para obtener su ID; confirmar el documento es una operación separada. Ventas confirmadas afectan stock. Compras confirmadas permiten recibir cantidades por ID de línea. Cotizaciones/pedidos pueden convertirse según las reglas del backend.
7. Pagos: elige documento, método e importe. Confirma. Ante pérdida de conexión, reintenta en la misma pantalla sin cambiar datos para conservar la clave idempotente. Si recargaste o cambiaste de pantalla, consulta primero historial/saldo. Un reverso requiere motivo.
8. SRI: configura ambiente y establecimiento antes de emitir. Pruebas=1, producción=2. Generar crea la factura; Procesar inicia firma/transmisión o consulta pendiente. Solo AUTHORIZED representa autorización. Descarga XML y RIDE mediante sus acciones; RIDE requiere autorización. No se afirma homologación tributaria ni soporte de regímenes especiales.
9. Reportes: elige fechas y sucursal. Los resultados corresponden al backend; las compras reflejan valor confirmado y no equivalen a contabilidad general. El inventario es actual, no al corte.
10. Mi cuenta permite sesiones, cambio de contraseña e invitaciones recibidas. Cambiar contraseña o revocar todas las sesiones vuelve al login. El cierre local elimina tokens incluso si la red impide confirmar revocación remota.

El botón de tema cambia entre claro y oscuro. Tab permite recorrer controles; Escape cierra confirmaciones cuando no hay operación en curso. En móvil, abre la navegación con el botón de menú.

Después de una alta correcta, los campos quedan limpios y la colección se actualiza
cuando dispone de consulta compatible. Un error conserva los valores. Al editar se
mantienen contexto e identificador y se carga la nueva versión del servidor.
El código de establecimiento SRI tiene tres dígitos (001); no hay código interno separado.
Si tu rol permite operar pero no listar sucursales, introduce el UUID asignado en la
barra superior y sal del campo. El servidor comprobará tu asignación.
