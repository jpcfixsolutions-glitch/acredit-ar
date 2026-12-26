# Mapa entidad–relación y recorridos

El diagrama general se divide en cuatro dominios. Una arista representa una FK, aunque sea compuesta. Las etiquetas son las columnas hijas. users representa exclusivamente la identidad externa de Auth. La [especificación DBML](acredit-ar.dbml) incluye las claves completas. command_receipts y audit_entries referencian recursos heterogéneos mediante identificador y operación, por lo que esos enlaces descriptivos no son FK.

## Identidad, oferta y compra

```mermaid
erDiagram
  users |o--o| profiles : "auth_id"
  organizations ||--o{ memberships : "organization_id"
  profiles ||--o{ memberships : "profile_id"
  profiles ||--o{ memberships : "assigned_by"
  profiles ||--o{ global_roles : "profile_id"
  profiles |o--o{ global_roles : "assigned_by"
  profiles |o--o{ global_roles : "revoked_by"
  organizations ||--o{ events : "organization_id"
  profiles ||--o{ events : "created_by"
  events ||--o{ event_access : "event_id"
  profiles ||--o{ event_access : "profile_id"
  profiles ||--o{ event_access : "assigned_by"
  profiles |o--o{ event_access : "revoked_by"
  events ||--o{ form_versions : "event_id"
  profiles ||--o{ form_versions : "created_by"
  events ||--o{ ticket_types : "event_id"
  ticket_types ||--o{ price_stages : "event_id,type_id"
  events ||--o{ inventory_blocks : "event_id"
  ticket_types |o--o{ inventory_blocks : "event_id,type_id"
  price_stages |o--o{ inventory_blocks : "event_id,type_id,stage_id"
  profiles ||--o{ inventory_blocks : "actor_id"
  events ||--o{ orders : "event_id,currency"
  commercial_terms |o--o{ orders : "event_id,terms_revision"
  form_versions ||--o{ orders : "event_id,form_revision"
  profiles ||--o{ orders : "buyer_id"
  orders ||--o{ order_units : "event_id,order_id"
  ticket_types ||--o{ order_units : "event_id,type_id"
  price_stages |o--o{ order_units : "event_id,type_id,stage_id"
```

## Dinero, emisión y colas

```mermaid
erDiagram
  orders ||--o{ payment_attempts : "order_id"
  profiles |o--o{ payment_attempts : "representative_id"
  payment_attempts ||--o{ payments : "order_id,attempt_id,provider,account_ref"
  payments ||--o{ payment_adjustments : "payment_id"
  refund_requests |o--o{ payment_adjustments : "refund_id,payment_id"
  profiles |o--o{ payment_adjustments : "actor_id"
  payments |o--o{ payment_incidents : "payment_id"
  payment_webhooks |o--o{ payment_incidents : "webhook_id"
  profiles |o--o{ payment_incidents : "resolved_by"
  order_units ||--o{ tickets : "event_id,unit_id"
  tickets ||--o{ ticket_credentials : "ticket_id"
  events ||--o{ checkins : "event_id"
  tickets |o--o{ checkins : "event_id,ticket_id"
  profiles ||--o{ checkins : "operator_id"
  profiles |o--o{ checkins : "reversed_by"
  orders ||--o{ notifications : "order_id"
  notifications ||--o{ notification_attempts : "notification_id"
```

## Informes y trazabilidad

```mermaid
erDiagram
  events ||--o{ report_share_links : "event_id"
  profiles ||--o{ report_share_links : "created_by"
  profiles |o--o{ report_share_links : "revoked_by"
  report_share_links ||--o{ report_access_sessions : "link_id"
  events ||--o{ report_access_logs : "event_id"
  report_share_links |o--o{ report_access_logs : "event_id,link_id"
  profiles |o--o{ report_access_logs : "viewer_id"
  profiles ||--o{ command_receipts : "actor_id"
  organizations |o--o{ audit_entries : "organization_id"
  events |o--o{ audit_entries : "organization_id,event_id"
  profiles |o--o{ audit_entries : "actor_id"
```

## Condiciones, devoluciones y caja

```mermaid
erDiagram
  events ||--o{ commercial_terms : "event_id"
  profiles ||--o{ commercial_terms : "created_by"
  payments ||--o{ refund_requests : "order_id,payment_id"
  profiles ||--o{ refund_requests : "requested_by"
  profiles |o--o{ refund_requests : "decided_by"
  refund_requests ||--o{ refund_units : "order_id,refund_id"
  order_units ||--o{ refund_units : "order_id,unit_id"
  events ||--o{ cash_movements : "event_id,currency"
  profiles ||--o{ cash_movements : "representative_id"
  profiles ||--o{ cash_movements : "receiver_id"
  profiles ||--o{ cash_movements : "delivered_by"
  cash_movements |o--o{ cash_movements : "event_id,currency,representative_id,correction_of"
  events ||--o{ settlement_entries : "event_id,currency"
  commercial_terms ||--o{ settlement_entries : "event_id,terms_revision"
  orders |o--o{ settlement_entries : "event_id,order_id"
  profiles ||--o{ settlement_entries : "posted_by"
```

## Inventario

```mermaid
flowchart TD
  E[Aforo de evento] --> T[Tipos con límite opcional]
  T --> S[Etapas con límite opcional]
  R[Retenidas] --> D[Cambio por hecho y ámbito]
  V[Asignadas] --> D
  B[Bloqueos] --> D
  D --> E
  D --> T
  D --> S
```

## Reserva

```mermaid
flowchart TD
  A[Solicitud con clave] --> B[Bloquear evento y depurar vencidas]
  B --> C{Todos los topes y datos válidos}
  C -->|Sí| D[Orden abierta y unidades retenidas]
  C -->|No| F[Revertir sin reserva parcial]
  D --> G{Conversión antes de vencer}
  G -->|Sí| H[Transferir retención a asignación]
  G -->|No| I[Liberar por vencimiento o anulación]
```

## Compra

```mermaid
flowchart TD
  A[Selección por UUID] --> B[Identificación de comprador]
  B --> C[Asistentes y revisión de formulario]
  C --> D[Reserva y foto comercial]
  D --> E{Total cero}
  E -->|Sí| F[Conversión inmediata]
  E -->|No| G[Intento de cobro]
  G --> H{Cobro imputable}
  H -->|Sí| F
  H -->|No| I[Consultar estado o conciliar]
```

## Pago digital

```mermaid
flowchart TD
  A[Intento persistido] --> B[Proveedor fuera de transacción]
  B --> C[Aviso verificado]
  C --> D[Inbox único]
  D --> E[Consulta oficial]
  E --> F{Operación real identificada}
  F -->|Sí| G[Registrar cobro una vez]
  G --> H{Vigente y sin otro aplicado}
  H -->|Sí| I[Convertir y emitir]
  H -->|No| J[Incidencia sin emisión]
  F -->|No| K[Reintento o revisión del aviso]
```

## Venta presencial

```mermaid
flowchart TD
  A[Contacto sin cupo] --> B[Representante y evento autorizados]
  B --> C[Comprador y asistentes]
  C --> D[Validar y reservar en inventario común]
  D --> E[Recibo único e importe exacto]
  E --> F{Permiso y reserva vigentes}
  F -->|Sí| G[Imputar y emitir]
  F -->|No| H[Denegar o conciliar dinero recibido]
```

## Emisión individual

```mermaid
flowchart TD
  A[Orden convertida] --> B[Una unidad asignada]
  B --> C[Ticket único]
  C --> D[Par vigente de QR y manual]
  C --> E[Dos tareas por orden en el mismo commit]
  D --> F[Rotación auditada]
  F --> D
```

## Acreditación

```mermaid
flowchart TD
  A[Escaneo o manual] --> B{Autorizado y conectado}
  B -->|No| C[Denegar]
  B -->|Sí| D[Validar par y evento]
  D --> E[Bloquear orden y derecho, releer]
  E --> F{Transición VALID a USED}
  F -->|Una fila| G[Ingreso y auditoría]
  F -->|Cero filas| H[Motivo sin segundo ingreso]
```

## Estadísticas privadas

```mermaid
flowchart TD
  A[Cuenta] --> B[Asignación actual]
  C[Enlace] --> D[Acción explícita y correo]
  D --> E[Sesión corta]
  B --> F[Autorizar evento y medidas]
  E --> F
  F --> G[Agregar y proteger grupos]
  G --> H[Registrar lectura o descarga]
  I[Revocación] --> J[Invalidar antes de nueva lectura]
```

## Notificaciones

```mermaid
flowchart TD
  A[Conversión confirmada] --> B[Correo pendiente]
  A --> C[WhatsApp pendiente]
  B --> D[Reclamar por canal]
  C --> D
  D --> E[Enviar sin locks]
  E --> F{Respuesta}
  F -->|Aceptada| G[Esperar entrega]
  F -->|Transitoria| H[Reintentar con espera]
  F -->|Ambigua| I[Conciliar]
  H --> D
```

Ver también el [diagrama de organizaciones y permisos](04-organizations.md) y las [once máquinas de estados](15-state-machines.md).
