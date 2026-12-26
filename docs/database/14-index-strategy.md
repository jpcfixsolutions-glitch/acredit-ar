# Índices y restricciones físicas

Cada PK y UNIQUE incondicional crea su propio índice. Evitar réplicas por columnas que ya forman el prefijo útil. Los índices únicos compuestos de evento e ID, aunque el ID sea global, son objetivos de FK para evitar cruces. PostgreSQL no crea automáticamente índices en el lado hijo. No indexar cada FK de auditor o concedente con padres permanentes sin consultas justificadas. [Restricciones PostgreSQL](https://www.postgresql.org/docs/current/ddl-constraints.html).

| Tabla                    | Estructura B-tree además de PK                                                                                         | Necesidad                                     |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `profiles`               | `UNIQUE (auth_id)`                                                                                                     | identidad sin duplicados                      |
| `memberships`            | `UNIQUE (organization_id,profile_id)`                                                                                  | una relación reactivable por par              |
| `memberships`            | `(profile_id)`                                                                                                         | clientes vinculados                           |
| `global_roles`           | `UNIQUE (profile_id,role_code) WHERE revoked_at IS NULL`                                                               | una concesión abierta por función             |
| `events`                 | `UNIQUE (id,currency)`                                                                                                 | moneda de ventas y movimientos                |
| `events`                 | `UNIQUE (slug)`                                                                                                        | ruta única                                    |
| `events`                 | `UNIQUE (public_id)`                                                                                                   | referencia pública                            |
| `events`                 | `UNIQUE (organization_id,id)`                                                                                          | auditoría dentro del cliente                  |
| `events`                 | `(organization_id,starts_at)`                                                                                          | agenda del cliente                            |
| `events`                 | `(starts_at,id) WHERE state='PUBLISHED'`                                                                               | catálogo por fecha                            |
| `event_access`           | `UNIQUE (event_id,profile_id,role_code) WHERE revoked_at IS NULL`                                                      | una asignación abierta                        |
| `event_access`           | `(profile_id,event_id) WHERE revoked_at IS NULL`                                                                       | eventos del sujeto                            |
| `form_versions`          | `UNIQUE (event_id,revision)`                                                                                           | versión exacta de cada compra                 |
| `ticket_types`           | `UNIQUE (event_id,id)`                                                                                                 | integridad de categoría por evento            |
| `ticket_types`           | `UNIQUE (event_id,name)`                                                                                               | nombre comercial sin duplicar                 |
| `price_stages`           | `UNIQUE (event_id,type_id,id)`                                                                                         | referencia exacta de etapa y tipo             |
| `inventory_blocks`       | `(event_id,expires_at) WHERE released_at IS NULL`                                                                      | liberar bloqueos vigentes                     |
| `commercial_terms`       | `UNIQUE (event_id,revision)`                                                                                           | contrato de cotización                        |
| `commercial_terms`       | `UNIQUE (event_id,effective_at)`                                                                                       | una versión por instante                      |
| `orders`                 | `UNIQUE (event_id,id)`                                                                                                 | unidades del mismo evento                     |
| `orders`                 | `UNIQUE (reference)`                                                                                                   | consulta externa opaca                        |
| `orders`                 | `(buyer_id,created_at,id)`                                                                                             | historial propio                              |
| `orders`                 | `(event_id,expires_at) WHERE reservation_state='ACTIVE'`                                                               | limpieza por evento                           |
| `orders`                 | `(expires_at,id) WHERE reservation_state='ACTIVE'`                                                                     | lotes globales de vencimiento                 |
| `orders`                 | `(event_id,created_at,id)`                                                                                             | órdenes por período                           |
| `order_units`            | `UNIQUE (order_id,id)`                                                                                                 | devolución por unidad de la orden             |
| `order_units`            | `UNIQUE (order_id,client_unit_id)`                                                                                     | evitar repetir una unidad                     |
| `order_units`            | `UNIQUE (event_id,id)`                                                                                                 | entrada del mismo evento                      |
| `order_units`            | `UNIQUE (event_id,issuer,document_kind,document_tag) WHERE document_tag IS NOT NULL AND state IN ('HELD','ALLOCATED')` | deduplicación activa                          |
| `order_units`            | `(event_id,type_id,stage_id,state)`                                                                                    | recuento de cupos y cortes                    |
| `payment_attempts`       | `UNIQUE (request_ref)`                                                                                                 | clave ante proveedor o comprobante de caja    |
| `payment_attempts`       | `UNIQUE (order_id,id,provider,account_ref)`                                                                            | intento y receptor verificados por cobro      |
| `payment_attempts`       | `UNIQUE (order_id) WHERE state IN ('CREATED','PENDING','UNKNOWN')`                                                     | un intento abierto                            |
| `payment_attempts`       | `(representative_id,created_at) WHERE representative_id IS NOT NULL`                                                   | rendición e historial                         |
| `payment_attempts`       | `(updated_at) WHERE state IN ('PENDING','UNKNOWN')`                                                                    | conciliación                                  |
| `payment_webhooks`       | `UNIQUE (provider,account_ref,message_ref)`                                                                            | deduplicar mensajes                           |
| `payment_webhooks`       | `(next_at,id) WHERE state IN ('RECEIVED','PROCESSING','RETRY')`                                                        | recuperar cola                                |
| `payments`               | `UNIQUE (order_id,id)`                                                                                                 | solicitud contra pago de la misma orden       |
| `payments`               | `UNIQUE (provider,account_ref,operation_ref)`                                                                          | una operación real                            |
| `payments`               | `UNIQUE (order_id) WHERE applied_at IS NOT NULL`                                                                       | solo una imputación histórica                 |
| `payments`               | `(order_id,attempt_id)`                                                                                                | conciliar todos los pagos                     |
| `payments`               | `(effective_at,id)`                                                                                                    | cierre contable                               |
| `refund_requests`        | `UNIQUE (requested_by,request_key)`                                                                                    | reintento de solicitud                        |
| `refund_requests`        | `UNIQUE (id,payment_id)`                                                                                               | ejecución contra el cobro autorizado          |
| `refund_requests`        | `UNIQUE (order_id,id)`                                                                                                 | unidades de la orden                          |
| `refund_requests`        | `(created_at) WHERE state='REQUESTED'`                                                                                 | pendientes de decisión                        |
| `refund_units`           | `UNIQUE (refund_id,unit_id)`                                                                                           | detalle de solicitud sin repetir unidad       |
| `refund_units`           | `(unit_id)`                                                                                                            | saldo por derecho                             |
| `payment_adjustments`    | `UNIQUE (refund_id) WHERE refund_id IS NOT NULL AND state<>'FAILED'`                                                   | evitar dos ejecuciones de la misma aprobación |
| `payment_adjustments`    | `UNIQUE (request_ref)`                                                                                                 | idempotencia de solicitud                     |
| `payment_adjustments`    | `UNIQUE (payment_id,external_ref)`                                                                                     | ajuste externo único por cargo                |
| `payment_adjustments`    | `(payment_id,state)`                                                                                                   | saldo ajustable por cobro                     |
| `payment_incidents`      | `UNIQUE (payment_id,reason) WHERE payment_id IS NOT NULL`                                                              | un caso por causa y pago                      |
| `payment_incidents`      | `UNIQUE (webhook_id,reason) WHERE webhook_id IS NOT NULL`                                                              | una incidencia por aviso y causa              |
| `payment_incidents`      | `(created_at) WHERE state='OPEN'`                                                                                      | bandeja de conciliación                       |
| `tickets`                | `UNIQUE (unit_id)`                                                                                                     | una emisión por unidad                        |
| `tickets`                | `UNIQUE (public_id)`                                                                                                   | localización pública sin privilegios          |
| `tickets`                | `UNIQUE (event_id,id)`                                                                                                 | alcance de control                            |
| `tickets`                | `(event_id,state)`                                                                                                     | conteos de derechos                           |
| `ticket_credentials`     | `UNIQUE (ticket_id,generation)`                                                                                        | historial de versiones                        |
| `ticket_credentials`     | `UNIQUE (ticket_id) WHERE revoked_at IS NULL`                                                                          | un par vigente                                |
| `ticket_credentials`     | `UNIQUE (qr_digest)`                                                                                                   | búsqueda QR                                   |
| `ticket_credentials`     | `UNIQUE (manual_digest)`                                                                                               | búsqueda manual                               |
| `checkins`               | `UNIQUE (operator_id,request_id)`                                                                                      | repetición de lectura                         |
| `checkins`               | `UNIQUE (ticket_id) WHERE result='ADMITTED' AND reversed_at IS NULL`                                                   | un ingreso sin revertir                       |
| `checkins`               | `(event_id,created_at,id)`                                                                                             | serie de puerta                               |
| `notifications`          | `UNIQUE (order_id,channel,purpose,generation)`                                                                         | una intención por entrega                     |
| `notifications`          | `(next_at,id) WHERE state IN ('QUEUED','RETRY','SENDING')`                                                             | tareas pendientes o abandonadas               |
| `notification_attempts`  | `UNIQUE (notification_id,attempt_no)`                                                                                  | orden de reintentos                           |
| `notification_attempts`  | `(provider,remote_id) WHERE remote_id IS NOT NULL`                                                                     | confirmaciones del canal                      |
| `report_share_links`     | `UNIQUE (event_id,id)`                                                                                                 | impedir cruces en accesos                     |
| `report_share_links`     | `UNIQUE (token_digest)`                                                                                                | buscar por huella                             |
| `report_share_links`     | `(event_id,created_at)`                                                                                                | listado de enlaces por evento                 |
| `report_access_sessions` | `UNIQUE (session_digest)`                                                                                              | validación por solicitud                      |
| `report_access_sessions` | `(link_id) WHERE revoked_at IS NULL`                                                                                   | revocar sesiones                              |
| `report_access_sessions` | `(expires_at)`                                                                                                         | limpieza de sesiones                          |
| `report_access_logs`     | `(event_id,created_at,id)`                                                                                             | auditar consultas y exportación               |
| `report_access_logs`     | `(created_at)`                                                                                                         | purga por plazo                               |
| `command_receipts`       | `UNIQUE (actor_id,operation,command_key)`                                                                              | un resultado por intención                    |
| `command_receipts`       | `(expires_at)`                                                                                                         | depuración por ventana                        |
| `audit_entries`          | `(event_id,created_at,id)`                                                                                             | línea de tiempo del evento                    |
| `audit_entries`          | `(resource_type,resource_id,created_at)`                                                                               | reconstruir cambios                           |
| `audit_entries`          | `(created_at)`                                                                                                         | archivo de auditoría                          |
| `cash_movements`         | `UNIQUE (reference)`                                                                                                   | un recibo por entrega                         |
| `cash_movements`         | `UNIQUE (event_id,currency,representative_id,id)`                                                                      | corregir solo en la misma caja                |
| `cash_movements`         | `(event_id,representative_id,received_at)`                                                                             | saldo por jornada                             |
| `settlement_entries`     | `UNIQUE (event_id,source_key)`                                                                                         | unicidad del hecho de origen                  |
| `settlement_entries`     | `UNIQUE (event_id) WHERE kind='EVENT_FEE'`                                                                             | una cuota fija por evento                     |
| `settlement_entries`     | `UNIQUE (order_id) WHERE kind='PLATFORM_COMMISSION'`                                                                   | una comisión consolidada por orden            |
| `settlement_entries`     | `(event_id,posted_at)`                                                                                                 | liquidación por fecha                         |

La exclusión adicional de price_stages usa GiST para type_id e intervalo semiabierto de etapas habilitadas. Ningún índice parcial depende de la hora actual. La vigencia se comprueba en la consulta. Los índices parciales exigen predicados compatibles en planes parametrizados. Medir consultas por slug, reserva, cierres por evento, búsquedas de puerta y reclamo de colas con distribución sesgada. Evitar incluir importes cambiantes, datos de documentos o contadores en claves sin evidencia. Un índice de búsqueda textual o particiones temporales se decidirán después de medir. Evaluar BRIN para archivo cronológico voluminoso. No particionar ingenuamente por fecha si rompe la unicidad global de pagos o credenciales.

## Diferencias de representación

El [DBML](acredit-ar.dbml) contiene la PK de auth.users como ancla externa, las columnas y referencias propias y los índices completos. El [SQL](schema-proposal.sql) es la propuesta física de referencia para CHECK, predicados parciales, exclusión GiST y RLS. No traducir una unicidad condicional a una global al importar DBML. El SQL incluye además triggers para importes, aforo, decisiones, emisión e ingreso. Persisten validaciones de comandos y permisos descritas en la [auditoría](../testing/phase-2a-architecture-audit.md). Revisar la [sintaxis de DBML](https://dbml.dbdiagram.io/docs/) antes de generar una nueva representación.

Se sustituyeron los dos UNIQUE completos de incidencias por parciales que excluyen la FK ausente. Cada incidente alimenta solo uno de esos índices. Se conservan los dos órdenes de expiración por descubrimiento global y limpieza por evento. Antes de añadir otro índice por estado, comparar escrituras, uso y tamaño con una muestra que incluya ventas cerradas.
