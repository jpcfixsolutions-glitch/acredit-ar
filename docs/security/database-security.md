# PostgreSQL y Supabase

Usar un esquema privado acredit para todas las tablas propias en una sola base. Dejarlo fuera de los esquemas expuestos por Data API. Si no se usa la API de datos, deshabilitarla en la implementación autorizada. Auth y Storage conservan sus superficies administradas. No publicar tablas ni vistas de datos personales en public. Un catálogo público futuro proyectará desde Express los campos permitidos. [Protección de Data API](https://supabase.com/docs/guides/api/securing-your-api).

## Separación de autoridad

- Propietario de objetos sin login y migrador dedicado con capacidad de adoptar ese rol únicamente en despliegue autorizado. Express conecta con rol de ejecución sin propiedad, sin superusuario, sin BYPASSRLS y sin membresía administrativa. Separar workers por función. Ningún acceso de frontend a Drizzle o conexión directa. No emplear service_role para consultas ordinarias.
- En 2B revocar USAGE, CREATE, EXECUTE y permisos predeterminados innecesarios de PUBLIC, anon y authenticated en el ámbito propio. Otorgar solo USAGE y EXECUTE a las rutinas requeridas o SELECT limitado cuando RLS y proyección lo permitan. Las funciones privilegiadas requieren propietario dedicado sin bypass, search_path fijo de confianza, nombres calificados, argumentos validados y EXECUTE restringido. Evitar vistas de propietario privilegiado. [RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).
- PostgreSQL permite omitir RLS a superusuarios y BYPASSRLS, incluidos normalmente postgres y service_role en Supabase. El dueño la omite salvo FORCE. Una clave secreta es privilegiada. Drizzle hereda el rol de su conexión. Verificar atributos, grants efectivos y propietarios en cada ambiente. [Políticas de PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).
- El SQL propuesto habilita ENABLE y FORCE sin políticas permisivas. Es una base cerrada que no habilita operaciones. Crear políticas explícitas USING y WITH CHECK por verbo y por rol técnico en la etapa de cada módulo. La identidad en una conexión SQL directa no procede automáticamente de Auth. Tras verificarla en Express, fijar el actor solo en el contexto de la transacción con set_config local y parámetros. Si falta, denegar. No aceptar variables de identidad del navegador. Este contexto no protege de un backend completamente comprometido. Restringir DML, validar otra vez en el comando y aislar credenciales.
- Verificar sujeto activo y grant vigente sin recursión de políticas, por ejemplo mediante una función acotada de lectura de autorizaciones con rol de consulta exclusivo. Nunca aceptar del cliente un identificador de perfil como prueba de identidad. Probar lectura cruzada y cambios de FK con los roles reales. En estadísticas solo permitir ejecutar consultas agregadas autorizadas. RLS por fila no restringe columnas.

## Matriz por entidad

Códigos acumulados como alternativas, siempre en el ámbito de la fila. SELECT puede ser solo una proyección. INSERT, UPDATE y DELETE significan operación mediada por el comando indicado, sin grants generales. Guion deniega.

- U catálogo de campos publicados. P propietario autenticado por perfil u orden. V observador limitado a lista mínima y agregados. R caja autorizada. K puerta autorizada. A administración interna según [matriz](permissions-matrix.md), incluido SUPER_ADMIN. I servicio de identidad controlado.
- O servicio de órdenes, inventario, cobro o emisión con identidad técnica distinta por operación y autorización previa. W entrega. H servicio de informes. L anexado de auditoría. T mantenimiento solo después de retención, conciliación y control de dependencias. Mantener excepciones de privacidad separadas del rol operativo.
- Aplicar igualdad por propietario para P, relación con evento y vigencia para V/R/K, capacidad del dominio para A y predicados de transición para servicios. En command_receipts permitir únicamente al creador técnico finalizar un resultado provisional en la misma transacción. Sin política de cambio posterior.

| Entidad                  | SELECT | INSERT | UPDATE | DELETE | Ámbito obligatorio                       | Riesgo                    |
| ------------------------ | ------ | ------ | ------ | ------ | ---------------------------------------- | ------------------------- |
| `organizations`          | A      | A      | A      | -      | cliente interno                          | fiscal y contacto         |
| `profiles`               | PA     | I      | PI     | -      | perfil propio o soporte                  | identidad y contacto      |
| `memberships`            | A      | A      | A      | -      | gestión interna                          | afiliación                |
| `global_roles`           | PI     | I      | I      | -      | propio y administración de identidad     | privilegios               |
| `events`                 | UAV    | A      | AO     | -      | proyección publicada o evento autorizado | configuración y aforo     |
| `event_access`           | PA     | A      | A      | -      | usuario y evento asignado                | permisos y WhatsApp       |
| `form_versions`          | UA     | A      | -      | -      | solo versión pública vigente             | definiciones internas     |
| `ticket_types`           | UA     | A      | AO     | -      | oferta publicada o gestión               | precio y límites          |
| `price_stages`           | UA     | A      | AO     | -      | oferta vigente o gestión                 | precios no publicados     |
| `inventory_blocks`       | A      | A      | AO     | -      | aforo del evento                         | motivo interno            |
| `commercial_terms`       | A      | A      | -      | -      | finanzas internas                        | condiciones comerciales   |
| `orders`                 | PAR    | O      | O      | -      | propietario o caja asignada              | comprador y dinero        |
| `order_units`            | PAR    | O      | O      | -      | orden y finalidad autorizada             | identidad y respuestas    |
| `payment_attempts`       | PAR    | O      | O      | -      | comprador y operador asignado            | referencias financieras   |
| `payment_webhooks`       | AO     | O      | O      | T      | conciliador interno                      | metadatos del proveedor   |
| `payments`               | PA     | O      | O      | -      | propietario mediante recibo o finanzas   | importes y liquidación    |
| `refund_requests`        | PA     | PO     | A      | -      | comprador propio y supervisor            | solicitud y motivo        |
| `refund_units`           | PA     | PO     | -      | -      | comprador propio y supervisor            | vínculo con inscripción   |
| `payment_adjustments`    | PA     | O      | O      | -      | recibo propio o finanzas                 | historial financiero      |
| `payment_incidents`      | A      | O      | A      | -      | finanzas                                 | incidencias internas      |
| `tickets`                | PAK    | O      | OK     | -      | titular o puerta asignada                | derecho individual        |
| `ticket_credentials`     | OK     | O      | O      | -      | solo servicio de emisión y validación    | credenciales protegidas   |
| `checkins`               | AK     | K      | A      | -      | puerta asignada o supervisor             | presencia y operador      |
| `notifications`          | PAW    | O      | W      | -      | titular ve estado y worker procesa       | estado de entrega         |
| `notification_attempts`  | AW     | W      | W      | T      | worker o soporte                         | referencia de entrega     |
| `report_share_links`     | AH     | A      | A      | -      | administrador y canje controlado         | destinatario y alcance    |
| `report_access_sessions` | H      | H      | H      | T      | únicamente canje y lectura privada       | desafío y sesión          |
| `report_access_logs`     | A      | H      | -      | T      | seguridad por evento                     | actividad privada         |
| `command_receipts`       | O      | O      | O      | T      | servicio del actor actual                | claves de operación       |
| `audit_entries`          | A      | L      | -      | T      | auditor interno y anexado limitado       | trazabilidad restringida  |
| `cash_movements`         | AR     | A      | -      | -      | caja propia y supervisor                 | rendición interna         |
| `settlement_entries`     | A      | AO     | -      | -      | finanzas internas                        | liquidación y retenciones |

La lectura de insumos para H ocurre dentro de una proyección agregada con identidad de solo lectura explícita sobre events, orders, order_units, inventory_blocks, ticket_types, price_stages, payments, payment_attempts, payment_adjustments, tickets y checkins, nunca SELECT libre del invitado. W recibe solo destino y material del pedido reclamado, con control de alcance, sin exportación masiva. El soporte P sobre órdenes no modifica importes ni estados. En perfiles P actualiza exclusivamente campos de contacto válidos. Los permisos de la tabla son un límite superior que debe desglosarse al implementar cada ruta.

## Verificaciones antes de habilitar cada dominio

| Camino                                 | Predicado mínimo de la política o rutina                                                                                                 | Prueba negativa                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Comprador                              | Perfil activo vinculado y buyer_id del pedido igual al sujeto. Resolver unidades por la FK a orden y derechos por unidad                 | Una referencia pública ajena tampoco devuelve el encabezado                                  |
| Caja y puerta                          | Grant vigente con role_code exacto y event_id igual al recurso. La caja solo ve su operación, la puerta solo datos mínimos de validación | Reutilizar una sesión en otro evento o tras expirar                                          |
| Informes                               | Versión y evento de la concesión o enlace, permiso por medida y agrupación antes de proyectar                                            | Prohibir SELECT individual aun con export habilitado                                         |
| Inventario                             | Permitir exclusivamente ejecución de la operación autorizada y comprobaciones de ámbito antes y después del cambio                       | Denegar DML directo, cantidades negativas y cambio del evento de un recurso                  |
| Conciliación, comunicación y auditoría | Rol técnico limitado a su cola, comando y estado de origen. Ningún rol de atención puede reescribir hechos                               | Intentar editar un pago confirmado, borrar auditoría o cambiar el destinatario de otra orden |

Toda comprobación sobre nuevas filas usa WITH CHECK además de la visibilidad USING cuando corresponda. Sin contexto verificado devolver denegación incluso dentro de un pool reutilizado.

## Límite de confianza de las pruebas

En un clúster desechable se verificó denegación por defecto y una política de lectura experimental con un rol sin propiedad ni bypass. El parámetro de prueba es manipulable por el propio rol. No autentica al titular. Las pruebas de integridad usan el propietario superusuario para aislar los controles físicos. [FORCE y excepciones de RLS](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

Los triggers de la propuesta son SECURITY INVOKER con ruta fija y EXECUTE retirado a PUBLIC. Necesitan visibilidad completa de los hechos relevantes y capacidad para actualizar contadores. **No conceder por eso UPDATE directo al proceso web.** Diseñar en cada tramo comandos de privilegios acotados con propietario de ejecución sin BYPASSRLS, políticas completas por operación, bloqueo de escrituras por fuera del comando y validación del actor derivado de sesión. Probar también resultados vacíos por políticas restrictivas que oculten hechos al sumar importes. Un trigger que valida el rol de un ID no autentica al invocador.

En [Drizzle](https://orm.drizzle.team/docs/get-started/supabase-new) usar un único tx para fijar contexto local parametrizado, leer permisos, escribir y confirmar. Ante error salir del callback y descartar el estado. Con [pool por transacción](https://supabase.com/docs/guides/database/connecting-to-postgres) evitar prepared statements persistentes, variables de sesión y supuestos de afinidad entre transacciones. Ensayar dos sujetos sucesivos y un rollback sobre la misma conexión. Ninguna de estas integraciones se ensayó contra el servicio.
