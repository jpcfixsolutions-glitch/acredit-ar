# acredit.ar · Informe de arquitectura de datos 2A

**Estado para el propietario** · Propuesta revisada en [laboratorio local](../testing/phase-2a-architecture-audit.md). La implementación física 2B queda detenida. Este informe cubre los 32 apartados solicitados y enlaza las especificaciones por dominio.

[Diagramas](02-entity-relationship.md) · [Diccionario](03-data-dictionary.md) · [SQL para revisión](schema-proposal.sql) · [DBML](acredit-ar.dbml) · [Estados](15-state-machines.md) · [Validación](../testing/phase-2a-validation.md)

## 1. Resumen ejecutivo

JPCFIX gestiona todos los eventos. Un cliente contrata el servicio y puede recibir estadísticas específicas por evento. La base de datos protege el inventario de web y caja, la identidad de cada asistente y los movimientos monetarios. El riesgo decisivo es que dos operaciones válidas intenten usar el mismo cupo. El diseño hace que compitan en PostgreSQL y que un pago sin cupo quede registrado para revisión.

## 2. Inspección del repositorio

El [inventario inicial](01-domain-model.md) describe versiones, pantallas, contratos y discrepancias. El sistema actual conserva la API de salud y las vistas locales de fases 0 y 1. La maqueta no demuestra permisos ni transacciones. Se conservó el trabajo previo del repositorio.

## 3 a 5. Modelo relacional, cantidad y finalidad

**32 tablas propias y 389 columnas** en un esquema privado compartido. Las 72 referencias declaradas incluyen la relación con auth.users, gestionada por Supabase, que se dibuja como entidad externa y no se crea. El [diccionario](03-data-dictionary.md) detalla obligatoriedad, valores iniciales, claves, restricciones, operaciones, sensibilidad y frecuencia. Los índices tienen su [justificación](14-index-strategy.md).

| N.º | Tabla                                                                  | Para qué existe                                                                  |
| --: | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
|   1 | [organizations](03-data-dictionary.md#organizations)                   | Identifica al contratante sin usar su nombre como permiso                        |
|   2 | [profiles](03-data-dictionary.md#profiles)                             | Conserva al actor aunque se desvincule su identidad                              |
|   3 | [memberships](03-data-dictionary.md#memberships)                       | Relaciona personas y contratantes sin heredar privilegios                        |
|   4 | [global_roles](03-data-dictionary.md#global_roles)                     | Separa identidad de funciones de plataforma                                      |
|   5 | [events](03-data-dictionary.md#events)                                 | Delimita el evento y serializa su aforo                                          |
|   6 | [event_access](03-data-dictionary.md#event_access)                     | Concede una función específica a una persona en un evento                        |
|   7 | [form_versions](03-data-dictionary.md#form_versions)                   | Congela definiciones y validaciones históricas del formulario                    |
|   8 | [ticket_types](03-data-dictionary.md#ticket_types)                     | Distingue categorías configurables y su límite local                             |
|   9 | [price_stages](03-data-dictionary.md#price_stages)                     | Fija un precio y cupo opcional por categoría e intervalo                         |
|  10 | [inventory_blocks](03-data-dictionary.md#inventory_blocks)             | Identifica bloqueos reversibles sin ventas ficticias                             |
|  11 | [commercial_terms](03-data-dictionary.md#commercial_terms)             | Versiona las bases y condiciones comerciales propuestas por evento               |
|  12 | [orders](03-data-dictionary.md#orders)                                 | Agrupa la reserva y la cotización inmutable de un comprador                      |
|  13 | [order_units](03-data-dictionary.md#order_units)                       | Representa una entrada nominal y su asistente sin dependencia del índice         |
|  14 | [payment_attempts](03-data-dictionary.md#payment_attempts)             | Registra una intención digital o una cobranza presencial, aun sin éxito          |
|  15 | [payment_webhooks](03-data-dictionary.md#payment_webhooks)             | Recibe avisos autenticados aunque todavía no se conozca la orden                 |
|  16 | [payments](03-data-dictionary.md#payments)                             | Conserva cada cobro confirmado y distingue el único aplicado                     |
|  17 | [refund_requests](03-data-dictionary.md#refund_requests)               | Separa la decisión administrativa de la operación monetaria                      |
|  18 | [refund_units](03-data-dictionary.md#refund_units)                     | Identifica exactamente los derechos e importes incluidos en la solicitud         |
|  19 | [payment_adjustments](03-data-dictionary.md#payment_adjustments)       | Distingue devoluciones y controversias con movimiento compensatorio              |
|  20 | [payment_incidents](03-data-dictionary.md#payment_incidents)           | Retiene diferencias de conciliación hasta su resolución explícita                |
|  21 | [tickets](03-data-dictionary.md#tickets)                               | Materializa un derecho por unidad con identidad pública independiente            |
|  22 | [ticket_credentials](03-data-dictionary.md#ticket_credentials)         | Rota QR y código alternativo como un par por entrada                             |
|  23 | [checkins](03-data-dictionary.md#checkins)                             | Distingue intentos, ingreso efectivo y reversión por supervisor                  |
|  24 | [notifications](03-data-dictionary.md#notifications)                   | Representa la tarea duradera para un canal y una entrega                         |
|  25 | [notification_attempts](03-data-dictionary.md#notification_attempts)   | Registra resultados técnicos por intento sin copiar el mensaje                   |
|  26 | [report_share_links](03-data-dictionary.md#report_share_links)         | Autoriza un destinatario y subconjunto concreto de métricas                      |
|  27 | [report_access_sessions](03-data-dictionary.md#report_access_sessions) | Aísla cada desafío y sesión verificada del enlace                                |
|  28 | [report_access_logs](03-data-dictionary.md#report_access_logs)         | Separa la telemetría de informes del historial comercial                         |
|  29 | [command_receipts](03-data-dictionary.md#command_receipts)             | Distingue reintentos de nuevos comandos con huella y resultado mínimo            |
|  30 | [audit_entries](03-data-dictionary.md#audit_entries)                   | Registra actor, motivo y cambio permitido de solo por inserción                  |
|  31 | [cash_movements](03-data-dictionary.md#cash_movements)                 | Registra entregas y correcciones de efectivo sin volver a registrar la venta     |
|  32 | [settlement_entries](03-data-dictionary.md#settlement_entries)         | Registra partidas de liquidación adicionales sin duplicar ventas ni devoluciones |

## 6. Entidades descartadas por redundancia

Se prescinde de cuentas con contraseñas propias, tablas o esquemas por cliente, padrón compartido de asistentes, reserva uno a uno adicional, renglones agregados regenerables, inventario de caja separado, catálogo de proveedores sin configuración propia, una segunda cola de envíos y estadísticas materializadas prematuras. Las [propuestas comerciales](18-financial-proposals.md) incorporan cinco entidades candidatas bajo reserva de aprobación. Ver [alternativas](../architecture/database-decisions.md).

## 7 a 9. Relaciones, organizaciones y permisos

La [organización](04-organizations.md) contrata muchos eventos. La [identidad](05-users-and-permissions.md) admite varias membresías y concesiones simultáneas. SUPER_ADMIN y ADMIN son internos. CUSTOMER opera sobre lo propio. EVENT_VIEWER, REPRESENTATIVE y ACCREDITATION_STAFF requieren asignación a un evento. El propietario de una orden puede declarar muchos [asistentes](07-attendees.md) sin crearles cuenta. Cada unidad da lugar como máximo a una entrada individual. Ver [matriz de permisos](../security/permissions-matrix.md).

## 10 y 11. Estadísticas privadas y enlaces

La cuenta usa concesiones actuales. El destinatario invitado usa un [enlace revocable](../security/private-report-access.md) y una sesión corta con verificación de correo. Las finanzas requieren verificación y permiso expreso. El servidor aplica filtros, reglas de grupos pequeños y límites de exportación antes de devolver datos. Las [métricas](12-private-statistics.md) distinguen derechos, ventas, movimientos y ajustes, por moneda y sin duplicar importes.

## 12 y 13. Inventario y concurrencia

Se elige el modelo híbrido de [contadores y hechos por unidad](08-inventory-and-reservations.md), con [bloqueos ordenados](../architecture/transaction-strategy.md), revisión de [precios y etapas](06-events-and-pricing.md) y reconciliación. La retención descuenta una vez. Convertir mueve de retenido a asignado sin volver a consumir aforo. El evento serializa los cambios de inventario. Para la última plaza solo se admite una operación. Su capacidad bajo picos aún debe medirse.

## 14 y 15. Pagos, vencimientos y efectivo

En [órdenes y pagos](09-orders-and-payments.md) se preservan cobros reales distintos incluso si no se pueden aplicar. Una sola imputación por orden. El pago tardío se concilia sin emitir automáticamente. PostgreSQL decide vigencia tras tomar bloqueos. La limpieza por lotes se complementa con recuperación al operar. Contactar por WhatsApp no reserva. Un representante autorizado utiliza el mismo aforo y recibos idempotentes.

## 16 y 17. Puerta y comunicaciones

La [acreditación](10-tickets-and-checkins.md) usa una transición condicional por derecho y una sola aceptación no revertida. La [entrega](11-notifications.md) registra dos tareas en el commit de venta y procesa después por canal. Ninguna falla de entrega revierte el derecho. La [auditoría](13-audit.md) conserva cambios y motivos sin copiar credenciales.

## 18 a 20. Seguridad, conexiones e índices

Esquema privado, RLS forzada y sin políticas abiertas en la propuesta. [Seguridad por entidad](../security/database-security.md) y [protección de datos](../security/data-protection.md). Para Express persistente se recomienda conexión directa cuando sea viable y Session Pooler como alternativa de red. Transaction Pooler compartido para procesos efímeros sin preparación persistente. Migrador separado por conexión directa preferente. El [presupuesto del pool](../architecture/database-decisions.md) depende del proyecto real. Se proponen 32 índices de PK, 44 de unicidad completa, 46 índices explícitos y una exclusión GiST. Validar coste de escritura y planes antes de desplegar.

## 21. Crecimiento estimado

| Escenario       | Asistentes | Filas aproximadas | Datos e índices en GB decimales |
| --------------- | ---------: | ----------------: | ------------------------------: |
| A · 10 eventos  |       5000 |            100170 |                           0,067 |
| B · 100 eventos |     200000 |           3708360 |                           2,542 |
| C · 500 eventos |    2500000 |          45609260 |                          31,448 |

Se trata de hipótesis de volumen por ciclo, sin archivos, copias ni WAL. Ver [supuestos por tabla y PDF bajo demanda](17-capacity-estimates.md).

## 22 a 24. Comprobaciones, pruebas pendientes y correcciones

La [segunda revisión](../testing/phase-2a-validation.md) contrastó el SQL, el DBML, las referencias, los diagramas y las reglas operativas. Se reforzó la relación de cada cobro con su intento y destinatario, la caducidad de la reserva y el uso único de desafíos. Pasaron las comprobaciones de formato, lint, TypeScript, compilación, las 24 pruebas de Vitest y las 48 de Playwright. Se diseñaron [65 casos](../testing/business-scenarios.md) con un [protocolo concurrente](../testing/concurrency-test-plan.md). Se ejercitó un subconjunto en PostgreSQL 17.12. Ver alcance en la auditoría. Las verificaciones del monorepo cubren únicamente la aplicación existente.

## 25. Decisiones comerciales pendientes

| Decisión                       | Alternativas y recomendación para revisar                                                                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pago tardío y devolución       | Revisión y oferta de devolución, frente a gracia previa o nueva reserva consentida. Recomendada revisión sin emisión automática                                   |
| Efectivo y cierre              | Contacto sin retención o reserva breve explícita. Recomendada la segunda solo al confirmar intención. Aprobar plazo y si se requieren cierres firmados            |
| Neto del organizador y divisas | Definir conceptos autorizados. No mostrar neto sin acuerdo ni combinar monedas. Liquidación multimoneda sujeta a proveedor                                        |
| Identificación y archivo       | Activar unicidad por evento solo si corresponde. Aprobar finalidades, tipos de documento, retención y supresión                                                   |
| Reportes                       | Propuesta conservadora de correo para todo enlace, grupos mínimos de diez, permiso de exportación separado y sin datos individuales. Aprobar umbrales y vigencias |
| Reembolsos, cortesías y puerta | Acordar quién autoriza y cuándo liberar derechos. Se propone anulación explícita por unidad sin uso, con motivo y sin liberación por mero reintegro               |

## 26. Riesgos residuales

Contención en eventos muy demandados, deriva si se permite DML fuera de procedimientos, bypass de RLS por roles privilegiados, retrasos de avisos, credenciales reenviadas e inferencia por cortes pequeños. Mitigaciones y pruebas en los documentos enlazados. Falta comprobar extensiones, driver, políticas, tiempos de bloqueo y recuperación real.

## 27 y 28. Archivos y memoria

Se generaron los documentos 00 a 18 en docs/database, SQL y DBML, cuatro documentos de seguridad, dos de arquitectura y tres de pruebas, todos enlazados desde este informe. Se actualizaron [AGENTS](../../AGENTS.md), [README](../../README.md), [progreso](../development/progress.md), [hoja de ruta](../development/roadmap.md), [decisiones](../architecture/decisions.md) y [principios de seguridad](../security/security-principles.md). Se conservó la historia de las fases previas.

## 29 a 32. Próxima etapa y cierre

El [plan de implementación física](16-migration-plan.md) propone comenzar por un laboratorio aislado, identidad, contratantes y permisos. No se modificó Supabase ni se utilizó ninguna credencial real. No se ejecutaron migraciones, conexiones a bases preexistentes, cambios visuales, cobros, envíos, despliegues, commits ni push.

**Evaluación** · La propuesta está preparada para revisión y para iniciar un primer ensayo físico aislado únicamente tras autorización de 2B. Las pruebas aisladas no acreditan seguridad efectiva ni rendimiento productivo. Se detiene aquí la fase 2A.
