# Diccionario físico propuesto

Cada apartado describe una tabla en el esquema privado acredit. El nombre de cada campo se indica con su tipo, nulabilidad y expresión por omisión. Sin valor predeterminado se debe enviar el campo obligatorio. Todo id es una PK UUID generada, created_at es la hora de inserción. En órdenes y unidades subtotal_minor expresa respectivamente la suma y el precio bruto de una unidad. Los sufijos _enc contienen sobres de cifrado con versión de clave. Los campos _digest y document_tag son huellas. Las revisiones de contenido actualizan updated_at en el comando que realiza el cambio.

Las FK indican columnas de origen, destino, cardinalidad desde una fila hija y máximo de hijas por padre. Toda actualización de clave usa RESTRICT. El borrado usa RESTRICT, salvo la desvinculación explícita de Auth. Las PK tienen índice único implícito. Los demás índices y sus consultas figuran junto a cada entidad. El [detalle de acceso](../security/database-security.md) define los códigos por operación. La demanda es cualitativa durante venta o ingreso.

## organizations

Identifica al contratante sin usar su nombre como permiso. Datos protegidos · fiscal y contacto. Alcance · cliente interno. Lectura/escritura · media/baja. Permisos S/I/U/D · A/A/A/-.

| Campo         | PostgreSQL   | Obligatorio | Omisión             |
| ------------- | ------------ | ----------- | ------------------- |
| `id` PK       | uuid         | Sí          | `gen_random_uuid()` |
| `trade_name`  | varchar(160) | Sí          | —                   |
| `legal_name`  | varchar(240) | No          | —                   |
| `tax_enc`     | bytea        | No          | —                   |
| `country`     | varchar(2)   | Sí          | —                   |
| `contact_enc` | bytea        | Sí          | —                   |
| `state`       | varchar(32)  | Sí          | `'ACTIVE'`          |
| `notes_enc`   | bytea        | No          | —                   |
| `updated_at`  | timestamptz  | Sí          | `clock_timestamp()` |
| `created_at`  | timestamptz  | Sí          | `clock_timestamp()` |

- CHECK `length(trim(trade_name))>0`.
- CHECK `country ~ '^[A-Z]{2}$'`.
- CHECK `state IN ('ACTIVE', 'SUSPENDED', 'ARCHIVED')`.

## profiles

Conserva al actor aunque se desvincule su identidad. Datos protegidos · identidad y contacto. Alcance · perfil propio o soporte. Lectura/escritura · alta/media. Permisos S/I/U/D · PA/I/PI/-.

| Campo        | PostgreSQL   | Obligatorio | Omisión             |
| ------------ | ------------ | ----------- | ------------------- |
| `id` PK      | uuid         | Sí          | `gen_random_uuid()` |
| `auth_id`    | uuid         | No          | —                   |
| `first_name` | varchar(100) | No          | —                   |
| `last_name`  | varchar(100) | No          | —                   |
| `phone_enc`  | bytea        | No          | —                   |
| `country`    | varchar(2)   | No          | —                   |
| `state`      | varchar(32)  | Sí          | `'ACTIVE'`          |
| `updated_at` | timestamptz  | Sí          | `clock_timestamp()` |
| `created_at` | timestamptz  | Sí          | `clock_timestamp()` |

- `auth_id` → `auth.users(id)` · 0..1 padre · 0..1 hijas · DELETE SET NULL.
- `UNIQUE (auth_id)` para identidad sin duplicados.
- CHECK `state <> 'ANONYMIZED' OR (auth_id IS NULL AND first_name IS NULL AND last_name IS NULL AND phone_enc IS NULL AND country IS NULL)`.
- CHECK `country ~ '^[A-Z]{2}$'`.
- CHECK `state IN ('ACTIVE', 'SUSPENDED', 'ANONYMIZED')`.

## memberships

Relaciona personas y contratantes sin heredar privilegios. Datos protegidos · afiliación. Alcance · gestión interna. Lectura/escritura · media/baja. Permisos S/I/U/D · A/A/A/-.

| Campo             | PostgreSQL  | Obligatorio | Omisión             |
| ----------------- | ----------- | ----------- | ------------------- |
| `id` PK           | uuid        | Sí          | `gen_random_uuid()` |
| `organization_id` | uuid        | Sí          | —                   |
| `profile_id`      | uuid        | Sí          | —                   |
| `assigned_by`     | uuid        | Sí          | —                   |
| `ended_at`        | timestamptz | No          | —                   |
| `created_at`      | timestamptz | Sí          | `clock_timestamp()` |

- `organization_id` → `acredit.organizations(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `profile_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `assigned_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (organization_id,profile_id)` para una relación reactivable por par.
- `(profile_id)` para clientes vinculados.
- CHECK `ended_at IS NULL OR ended_at>=created_at`.

## global_roles

Separa identidad de funciones de plataforma. Datos protegidos · privilegios. Alcance · propio y administración de identidad. Lectura/escritura · alta/baja. Permisos S/I/U/D · PI/I/I/-.

| Campo          | PostgreSQL  | Obligatorio | Omisión             |
| -------------- | ----------- | ----------- | ------------------- |
| `id` PK        | uuid        | Sí          | `gen_random_uuid()` |
| `profile_id`   | uuid        | Sí          | —                   |
| `role_code`    | varchar(32) | Sí          | —                   |
| `capabilities` | jsonb       | Sí          | —                   |
| `assigned_by`  | uuid        | No          | —                   |
| `expires_at`   | timestamptz | No          | —                   |
| `revoked_at`   | timestamptz | No          | —                   |
| `revoked_by`   | uuid        | No          | —                   |
| `created_at`   | timestamptz | Sí          | `clock_timestamp()` |

- `profile_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `assigned_by` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `revoked_by` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (profile_id,role_code) WHERE revoked_at IS NULL` para una concesión abierta por función.
- CHECK `(revoked_at IS NULL)=(revoked_by IS NULL) AND (expires_at IS NULL OR expires_at>created_at) AND (revoked_at IS NULL OR revoked_at>=created_at)`.
- CHECK `assigned_by IS NOT NULL OR role_code IN ('CUSTOMER','SUPER_ADMIN')`.
- CHECK `jsonb_typeof(capabilities)='object'`.
- CHECK `role_code IN ('SUPER_ADMIN', 'ADMIN', 'CUSTOMER')`.

## events

Delimita el evento y serializa su aforo. Datos protegidos · configuración y aforo. Alcance · proyección publicada o evento autorizado. Lectura/escritura · alta/alta. Permisos S/I/U/D · UAV/A/AO/-.

| Campo                  | PostgreSQL   | Obligatorio | Omisión             |
| ---------------------- | ------------ | ----------- | ------------------- |
| `id` PK                | uuid         | Sí          | `gen_random_uuid()` |
| `organization_id`      | uuid         | Sí          | —                   |
| `public_id`            | uuid         | Sí          | `gen_random_uuid()` |
| `slug`                 | varchar(140) | Sí          | —                   |
| `title`                | varchar(200) | Sí          | —                   |
| `description`          | text         | Sí          | —                   |
| `category`             | varchar(80)  | Sí          | —                   |
| `content`              | jsonb        | Sí          | —                   |
| `media`                | jsonb        | Sí          | —                   |
| `mode`                 | varchar(32)  | Sí          | —                   |
| `country`              | varchar(2)   | No          | —                   |
| `region`               | varchar(100) | No          | —                   |
| `city`                 | varchar(120) | No          | —                   |
| `venue`                | varchar(180) | No          | —                   |
| `address`              | varchar(300) | No          | —                   |
| `time_zone`            | varchar(80)  | Sí          | —                   |
| `starts_at`            | timestamptz  | Sí          | —                   |
| `ends_at`              | timestamptz  | Sí          | —                   |
| `sales_open`           | timestamptz  | Sí          | —                   |
| `sales_close`          | timestamptz  | Sí          | —                   |
| `entry_open`           | timestamptz  | Sí          | —                   |
| `entry_close`          | timestamptz  | Sí          | —                   |
| `currency`             | varchar(3)   | Sí          | —                   |
| `purchase_limit`       | integer      | Sí          | —                   |
| `hold_seconds`         | integer      | Sí          | `900`               |
| `unique_document`      | boolean      | Sí          | `false`             |
| `payment_config`       | jsonb        | Sí          | —                   |
| `entry_config`         | jsonb        | Sí          | —                   |
| `communication_config` | jsonb        | Sí          | —                   |
| `state`                | varchar(32)  | Sí          | `'DRAFT'`           |
| `capacity`             | integer      | Sí          | —                   |
| `held`                 | integer      | Sí          | `0`                 |
| `allocated`            | integer      | Sí          | `0`                 |
| `blocked`              | integer      | Sí          | `0`                 |
| `version`              | bigint       | Sí          | `1`                 |
| `created_by`           | uuid         | Sí          | —                   |
| `updated_at`           | timestamptz  | Sí          | `clock_timestamp()` |
| `created_at`           | timestamptz  | Sí          | `clock_timestamp()` |

- `organization_id` → `acredit.organizations(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `created_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (id,currency)` para moneda de ventas y movimientos.
- `UNIQUE (slug)` para ruta única.
- `UNIQUE (public_id)` para referencia pública.
- `UNIQUE (organization_id,id)` para auditoría dentro del cliente.
- `(organization_id,starts_at)` para agenda del cliente.
- `(starts_at,id) WHERE state='PUBLISHED'` para catálogo por fecha.
- CHECK `slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`.
- CHECK `starts_at<ends_at AND sales_open<sales_close AND entry_open<entry_close`.
- CHECK `purchase_limit>0 AND hold_seconds>0 AND version>0`.
- CHECK `(capacity IS NULL OR capacity>=0) AND held>=0 AND allocated>=0 AND blocked>=0 AND (capacity IS NULL OR held::bigint+allocated+blocked<=capacity)`.
- CHECK `jsonb_typeof(content)='object'`.
- CHECK `jsonb_typeof(media)='object'`.
- CHECK `country ~ '^[A-Z]{2}$'`.
- CHECK `currency ~ '^[A-Z]{3}$'`.
- CHECK `jsonb_typeof(payment_config)='object'`.
- CHECK `jsonb_typeof(entry_config)='object'`.
- CHECK `jsonb_typeof(communication_config)='object'`.
- CHECK `mode IN ('IN_PERSON', 'ONLINE', 'HYBRID')`.
- CHECK `state IN ('DRAFT', 'PUBLISHED', 'PAUSED', 'CANCELLED', 'COMPLETED', 'ARCHIVED')`.

## event_access

Concede una función específica a una persona en un evento. Datos protegidos · permisos y WhatsApp. Alcance · usuario y evento asignado. Lectura/escritura · alta/baja. Permisos S/I/U/D · PA/A/A/-.

| Campo          | PostgreSQL  | Obligatorio | Omisión             |
| -------------- | ----------- | ----------- | ------------------- |
| `id` PK        | uuid        | Sí          | `gen_random_uuid()` |
| `event_id`     | uuid        | Sí          | —                   |
| `profile_id`   | uuid        | Sí          | —                   |
| `role_code`    | varchar(32) | Sí          | —                   |
| `capabilities` | jsonb       | Sí          | —                   |
| `contact_enc`  | bytea       | No          | —                   |
| `assigned_by`  | uuid        | Sí          | —                   |
| `expires_at`   | timestamptz | No          | —                   |
| `revoked_at`   | timestamptz | No          | —                   |
| `revoked_by`   | uuid        | No          | —                   |
| `created_at`   | timestamptz | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `profile_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `assigned_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `revoked_by` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,profile_id,role_code) WHERE revoked_at IS NULL` para una asignación abierta.
- `(profile_id,event_id) WHERE revoked_at IS NULL` para eventos del sujeto.
- CHECK `(revoked_at IS NULL)=(revoked_by IS NULL) AND (expires_at IS NULL OR expires_at>created_at) AND (revoked_at IS NULL OR revoked_at>=created_at)`.
- CHECK `contact_enc IS NULL OR role_code='REPRESENTATIVE'`.
- CHECK `jsonb_typeof(capabilities)='object'`.
- CHECK `role_code IN ('EVENT_VIEWER', 'REPRESENTATIVE', 'ACCREDITATION_STAFF')`.

## form_versions

Congela definiciones y validaciones históricas del formulario. Datos protegidos · definiciones internas. Alcance · solo versión pública vigente. Lectura/escritura · alta/baja. Permisos S/I/U/D · UA/A/-/-.

| Campo          | PostgreSQL  | Obligatorio | Omisión             |
| -------------- | ----------- | ----------- | ------------------- |
| `id` PK        | uuid        | Sí          | `gen_random_uuid()` |
| `event_id`     | uuid        | Sí          | —                   |
| `revision`     | integer     | Sí          | —                   |
| `definition`   | jsonb       | Sí          | —                   |
| `published_at` | timestamptz | No          | —                   |
| `created_by`   | uuid        | Sí          | —                   |
| `created_at`   | timestamptz | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `created_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,revision)` para versión exacta de cada compra.
- CHECK `revision>0`.
- CHECK `jsonb_typeof(definition)='object'`.

## ticket_types

Distingue categorías configurables y su límite local. Datos protegidos · precio y límites. Alcance · oferta publicada o gestión. Lectura/escritura · alta/alta. Permisos S/I/U/D · UA/A/AO/-.

| Campo            | PostgreSQL   | Obligatorio | Omisión             |
| ---------------- | ------------ | ----------- | ------------------- |
| `id` PK          | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`       | uuid         | Sí          | —                   |
| `name`           | varchar(100) | Sí          | —                   |
| `description`    | text         | No          | —                   |
| `enabled`        | boolean      | Sí          | `true`              |
| `position`       | integer      | Sí          | `0`                 |
| `purchase_limit` | integer      | No          | —                   |
| `rules`          | jsonb        | Sí          | —                   |
| `base_minor`     | bigint       | Sí          | —                   |
| `capacity`       | integer      | No          | —                   |
| `held`           | integer      | Sí          | `0`                 |
| `allocated`      | integer      | Sí          | `0`                 |
| `blocked`        | integer      | Sí          | `0`                 |
| `updated_at`     | timestamptz  | Sí          | `clock_timestamp()` |
| `created_at`     | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,id)` para integridad de categoría por evento.
- `UNIQUE (event_id,name)` para nombre comercial sin duplicar.
- CHECK `(capacity IS NULL OR capacity>=0) AND held>=0 AND allocated>=0 AND blocked>=0 AND (capacity IS NULL OR held::bigint+allocated+blocked<=capacity)`.
- CHECK `base_minor>=0 AND (purchase_limit IS NULL OR purchase_limit>0)`.
- CHECK `length(trim(name))>0`.
- CHECK `jsonb_typeof(rules)='object'`.

## price_stages

Fija un precio y cupo opcional por categoría e intervalo. Datos protegidos · precios no publicados. Alcance · oferta vigente o gestión. Lectura/escritura · alta/alta. Permisos S/I/U/D · UA/A/AO/-.

| Campo         | PostgreSQL   | Obligatorio | Omisión             |
| ------------- | ------------ | ----------- | ------------------- |
| `id` PK       | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`    | uuid         | Sí          | —                   |
| `type_id`     | uuid         | Sí          | —                   |
| `name`        | varchar(100) | Sí          | —                   |
| `starts_at`   | timestamptz  | Sí          | —                   |
| `ends_at`     | timestamptz  | Sí          | —                   |
| `price_minor` | bigint       | Sí          | —                   |
| `enabled`     | boolean      | Sí          | `true`              |
| `capacity`    | integer      | No          | —                   |
| `held`        | integer      | Sí          | `0`                 |
| `allocated`   | integer      | Sí          | `0`                 |
| `blocked`     | integer      | Sí          | `0`                 |
| `created_at`  | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id,type_id` → `acredit.ticket_types(event_id,id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,type_id,id)` para referencia exacta de etapa y tipo.
- Exclusión GiST por categoría y rango activo para impedir precios simultáneos.
- CHECK `(capacity IS NULL OR capacity>=0) AND held>=0 AND allocated>=0 AND blocked>=0 AND (capacity IS NULL OR held::bigint+allocated+blocked<=capacity)`.
- CHECK `starts_at<ends_at AND price_minor>=0`.

## inventory_blocks

Identifica bloqueos reversibles sin ventas ficticias. Datos protegidos · motivo interno. Alcance · aforo del evento. Lectura/escritura · media/baja. Permisos S/I/U/D · A/A/AO/-.

| Campo         | PostgreSQL   | Obligatorio | Omisión             |
| ------------- | ------------ | ----------- | ------------------- |
| `id` PK       | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`    | uuid         | Sí          | —                   |
| `type_id`     | uuid         | No          | —                   |
| `stage_id`    | uuid         | No          | —                   |
| `quantity`    | integer      | Sí          | —                   |
| `reason`      | varchar(180) | Sí          | —                   |
| `actor_id`    | uuid         | Sí          | —                   |
| `expires_at`  | timestamptz  | No          | —                   |
| `released_at` | timestamptz  | No          | —                   |
| `created_at`  | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,type_id` → `acredit.ticket_types(event_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,type_id,stage_id` → `acredit.price_stages(event_id,type_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `actor_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `(event_id,expires_at) WHERE released_at IS NULL` para liberar bloqueos vigentes.
- CHECK `quantity>0 AND (stage_id IS NULL OR type_id IS NOT NULL)`.
- CHECK `expires_at IS NULL OR expires_at>created_at`.
- CHECK `released_at IS NULL OR released_at>=created_at`.

## commercial_terms

Versiona las bases y condiciones comerciales propuestas por evento. Datos protegidos · condiciones comerciales. Alcance · finanzas internas. Lectura/escritura · alta/baja. Permisos S/I/U/D · A/A/-/-.

| Campo          | PostgreSQL  | Obligatorio | Omisión             |
| -------------- | ----------- | ----------- | ------------------- |
| `id` PK        | uuid        | Sí          | `gen_random_uuid()` |
| `event_id`     | uuid        | Sí          | —                   |
| `revision`     | integer     | Sí          | —                   |
| `rate_ppm`     | integer     | Sí          | —                   |
| `unit_minor`   | bigint      | Sí          | —                   |
| `event_minor`  | bigint      | Sí          | —                   |
| `fee_payer`    | varchar(32) | Sí          | —                   |
| `basis`        | varchar(32) | Sí          | —                   |
| `policy`       | jsonb       | Sí          | —                   |
| `effective_at` | timestamptz | Sí          | —                   |
| `created_by`   | uuid        | Sí          | —                   |
| `created_at`   | timestamptz | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `created_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,revision)` para contrato de cotización.
- `UNIQUE (event_id,effective_at)` para una versión por instante.
- CHECK `revision>0 AND rate_ppm BETWEEN 0 AND 1000000 AND unit_minor>=0 AND event_minor>=0`.
- CHECK `jsonb_typeof(policy)='object'`.
- CHECK `fee_payer IN ('BUYER', 'ORGANIZER', 'SPLIT')`.
- CHECK `basis IN ('NOMINAL', 'DISCOUNTED')`.

## orders

Agrupa la reserva y la cotización inmutable de un comprador. Datos protegidos · comprador y dinero. Alcance · propietario o caja asignada. Lectura/escritura · alta/alta. Permisos S/I/U/D · PAR/O/O/-.

| Campo                   | PostgreSQL  | Obligatorio | Omisión             |
| ----------------------- | ----------- | ----------- | ------------------- |
| `id` PK                 | uuid        | Sí          | `gen_random_uuid()` |
| `event_id`              | uuid        | Sí          | —                   |
| `buyer_id`              | uuid        | Sí          | —                   |
| `buyer_enc`             | bytea       | No          | —                   |
| `form_revision`         | integer     | Sí          | —                   |
| `reference`             | uuid        | Sí          | `gen_random_uuid()` |
| `terms_revision`        | integer     | No          | —                   |
| `origin`                | varchar(32) | Sí          | —                   |
| `state`                 | varchar(32) | Sí          | `'OPEN'`            |
| `reservation_state`     | varchar(32) | Sí          | `'ACTIVE'`          |
| `expires_at`            | timestamptz | Sí          | —                   |
| `reservation_closed_at` | timestamptz | No          | —                   |
| `currency`              | varchar(3)  | Sí          | —                   |
| `subtotal_minor`        | bigint      | Sí          | —                   |
| `discount_minor`        | bigint      | Sí          | `0`                 |
| `fee_minor`             | bigint      | Sí          | `0`                 |
| `total_minor`           | bigint      | Sí          | —                   |
| `event_snapshot`        | jsonb       | Sí          | —                   |
| `created_at`            | timestamptz | Sí          | `clock_timestamp()` |

- `event_id,currency` → `acredit.events(id,currency)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,terms_revision` → `acredit.commercial_terms(event_id,revision)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,form_revision` → `acredit.form_versions(event_id,revision)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `buyer_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,id)` para unidades del mismo evento.
- `UNIQUE (reference)` para consulta externa opaca.
- `(buyer_id,created_at,id)` para historial propio.
- `(event_id,expires_at) WHERE reservation_state='ACTIVE'` para limpieza por evento.
- `(expires_at,id) WHERE reservation_state='ACTIVE'` para lotes globales de vencimiento.
- `(event_id,created_at,id)` para órdenes por período.
- CHECK `subtotal_minor>=0 AND discount_minor BETWEEN 0 AND subtotal_minor AND fee_minor>=0 AND total_minor=subtotal_minor-discount_minor+fee_minor`.
- CHECK `expires_at>created_at`.
- CHECK `(reservation_state='ACTIVE')=(reservation_closed_at IS NULL)`.
- CHECK `(state='OPEN' AND reservation_state='ACTIVE') OR (state='FULFILLED' AND reservation_state='CONVERTED') OR (state='CANCELLED' AND reservation_state IN ('EXPIRED','CANCELLED','CONVERTED'))`.
- CHECK `origin<>'COURTESY' OR total_minor=0`.
- CHECK `state<>'OPEN' OR buyer_enc IS NOT NULL`.
- CHECK `reservation_state<>'CONVERTED' OR reservation_closed_at<expires_at`.
- CHECK `reservation_state<>'EXPIRED' OR reservation_closed_at>=expires_at`.
- CHECK `currency ~ '^[A-Z]{3}$'`.
- CHECK `jsonb_typeof(event_snapshot)='object'`.
- CHECK `origin IN ('WEB', 'DESK', 'COURTESY')`.
- CHECK `state IN ('OPEN', 'FULFILLED', 'CANCELLED')`.
- CHECK `reservation_state IN ('ACTIVE', 'CONVERTED', 'EXPIRED', 'CANCELLED')`.

## order_units

Representa una entrada nominal y su asistente sin dependencia del índice. Datos protegidos · identidad y respuestas. Alcance · orden y finalidad autorizada. Lectura/escritura · alta/alta. Permisos S/I/U/D · PAR/O/O/-.

| Campo            | PostgreSQL   | Obligatorio | Omisión             |
| ---------------- | ------------ | ----------- | ------------------- |
| `id` PK          | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`       | uuid         | Sí          | —                   |
| `order_id`       | uuid         | Sí          | —                   |
| `type_id`        | uuid         | Sí          | —                   |
| `stage_id`       | uuid         | No          | —                   |
| `client_unit_id` | uuid         | Sí          | —                   |
| `type_label`     | varchar(100) | Sí          | —                   |
| `stage_label`    | varchar(100) | No          | —                   |
| `state`          | varchar(32)  | Sí          | `'HELD'`            |
| `attendee_enc`   | bytea        | No          | —                   |
| `issuer`         | varchar(2)   | No          | —                   |
| `document_kind`  | varchar(40)  | No          | —                   |
| `document_tag`   | bytea        | No          | —                   |
| `answers_enc`    | bytea        | No          | —                   |
| `origin_country` | varchar(2)   | No          | —                   |
| `subtotal_minor` | bigint       | Sí          | —                   |
| `discount_minor` | bigint       | Sí          | `0`                 |
| `fee_minor`      | bigint       | Sí          | `0`                 |
| `total_minor`    | bigint       | Sí          | —                   |
| `released_at`    | timestamptz  | No          | —                   |
| `created_at`     | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id,order_id` → `acredit.orders(event_id,id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,type_id` → `acredit.ticket_types(event_id,id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,type_id,stage_id` → `acredit.price_stages(event_id,type_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (order_id,id)` para devolución por unidad de la orden.
- `UNIQUE (order_id,client_unit_id)` para evitar repetir una unidad.
- `UNIQUE (event_id,id)` para entrada del mismo evento.
- `UNIQUE (event_id,issuer,document_kind,document_tag) WHERE document_tag IS NOT NULL AND state IN ('HELD','ALLOCATED')` para deduplicación activa.
- `(event_id,type_id,stage_id,state)` para recuento de cupos y cortes.
- CHECK `subtotal_minor>=0 AND discount_minor BETWEEN 0 AND subtotal_minor AND fee_minor>=0 AND total_minor=subtotal_minor-discount_minor+fee_minor`.
- CHECK `(state='RELEASED')=(released_at IS NOT NULL)`.
- CHECK `state='RELEASED' OR attendee_enc IS NOT NULL`.
- CHECK `document_tag IS NULL OR (issuer IS NOT NULL AND document_kind IS NOT NULL AND octet_length(document_tag)=32)`.
- CHECK `(stage_id IS NULL)=(stage_label IS NULL)`.
- CHECK `length(trim(type_label))>0`.
- CHECK `issuer ~ '^[A-Z]{2}$'`.
- CHECK `origin_country ~ '^[A-Z]{2}$'`.
- CHECK `state IN ('HELD', 'ALLOCATED', 'RELEASED')`.

## payment_attempts

Registra una intención digital o una cobranza presencial, aun sin éxito. Datos protegidos · referencias financieras. Alcance · comprador y operador asignado. Lectura/escritura · alta/alta. Permisos S/I/U/D · PAR/O/O/-.

| Campo               | PostgreSQL   | Obligatorio | Omisión             |
| ------------------- | ------------ | ----------- | ------------------- |
| `id` PK             | uuid         | Sí          | `gen_random_uuid()` |
| `order_id`          | uuid         | Sí          | —                   |
| `rail`              | varchar(32)  | Sí          | —                   |
| `provider`          | varchar(48)  | Sí          | —                   |
| `account_ref`       | varchar(100) | Sí          | —                   |
| `request_ref`       | uuid         | Sí          | `gen_random_uuid()` |
| `representative_id` | uuid         | No          | —                   |
| `state`             | varchar(32)  | Sí          | `'CREATED'`         |
| `updated_at`        | timestamptz  | Sí          | `clock_timestamp()` |
| `created_at`        | timestamptz  | Sí          | `clock_timestamp()` |

- `order_id` → `acredit.orders(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `representative_id` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (request_ref)` para clave ante proveedor o comprobante de caja.
- `UNIQUE (order_id,id,provider,account_ref)` para intento y receptor verificados por cobro.
- `UNIQUE (order_id) WHERE state IN ('CREATED','PENDING','UNKNOWN')` para un intento abierto.
- `(representative_id,created_at) WHERE representative_id IS NOT NULL` para rendición e historial.
- `(updated_at) WHERE state IN ('PENDING','UNKNOWN')` para conciliación.
- CHECK `(rail='CASH')=(representative_id IS NOT NULL)`.
- CHECK `length(trim(account_ref))>0 AND length(trim(provider))>0`.
- CHECK `rail IN ('DIGITAL', 'CASH')`.
- CHECK `state IN ('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'UNKNOWN')`.

## payment_webhooks

Recibe avisos autenticados aunque todavía no se conozca la orden. Datos protegidos · metadatos del proveedor. Alcance · conciliador interno. Lectura/escritura · media/alta. Permisos S/I/U/D · AO/O/O/T.

| Campo            | PostgreSQL   | Obligatorio | Omisión             |
| ---------------- | ------------ | ----------- | ------------------- |
| `id` PK          | uuid         | Sí          | `gen_random_uuid()` |
| `provider`       | varchar(48)  | Sí          | —                   |
| `account_ref`    | varchar(100) | Sí          | —                   |
| `message_ref`    | varchar(180) | Sí          | —                   |
| `operation_ref`  | varchar(180) | Sí          | —                   |
| `payload_digest` | bytea        | Sí          | —                   |
| `state`          | varchar(32)  | Sí          | `'RECEIVED'`        |
| `processed_at`   | timestamptz  | No          | —                   |
| `next_at`        | timestamptz  | Sí          | `clock_timestamp()` |
| `attempts`       | integer      | Sí          | `0`                 |
| `lease_until`    | timestamptz  | No          | —                   |
| `lease_id`       | uuid         | No          | —                   |
| `created_at`     | timestamptz  | Sí          | `clock_timestamp()` |

- `UNIQUE (provider,account_ref,message_ref)` para deduplicar mensajes.
- `(next_at,id) WHERE state IN ('RECEIVED','PROCESSING','RETRY')` para recuperar cola.
- CHECK `(state='PROCESSED')=(processed_at IS NOT NULL) AND attempts>=0 AND octet_length(payload_digest)=32`.
- CHECK `(state='PROCESSING')=(lease_until IS NOT NULL) AND (lease_id IS NULL)=(lease_until IS NULL)`.
- CHECK `state IN ('RECEIVED', 'PROCESSING', 'PROCESSED', 'REVIEW', 'RETRY')`.

## payments

Conserva cada cobro confirmado y distingue el único aplicado. Datos protegidos · importes y liquidación. Alcance · propietario mediante recibo o finanzas. Lectura/escritura · alta/alta. Permisos S/I/U/D · PA/O/O/-.

| Campo                 | PostgreSQL   | Obligatorio | Omisión             |
| --------------------- | ------------ | ----------- | ------------------- |
| `id` PK               | uuid         | Sí          | `gen_random_uuid()` |
| `order_id`            | uuid         | Sí          | —                   |
| `attempt_id`          | uuid         | Sí          | —                   |
| `provider`            | varchar(48)  | Sí          | —                   |
| `account_ref`         | varchar(100) | Sí          | —                   |
| `operation_ref`       | varchar(180) | Sí          | —                   |
| `amount_minor`        | bigint       | Sí          | —                   |
| `currency`            | varchar(3)   | Sí          | —                   |
| `provider_fee_minor`  | bigint       | No          | —                   |
| `settlement_minor`    | bigint       | No          | —                   |
| `settlement_currency` | varchar(3)   | No          | —                   |
| `effective_at`        | timestamptz  | Sí          | —                   |
| `applied_at`          | timestamptz  | No          | —                   |
| `state`               | varchar(32)  | Sí          | `'UNAPPLIED'`       |
| `created_at`          | timestamptz  | Sí          | `clock_timestamp()` |

- `order_id,attempt_id,provider,account_ref` → `acredit.payment_attempts(order_id,id,provider,account_ref)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (order_id,id)` para solicitud contra pago de la misma orden.
- `UNIQUE (provider,account_ref,operation_ref)` para una operación real.
- `UNIQUE (order_id) WHERE applied_at IS NOT NULL` para solo una imputación histórica.
- `(order_id,attempt_id)` para conciliar todos los pagos.
- `(effective_at,id)` para cierre contable.
- CHECK `length(trim(operation_ref))>0 AND amount_minor>0 AND (provider_fee_minor IS NULL OR provider_fee_minor>=0)`.
- CHECK `(settlement_minor IS NULL)=(settlement_currency IS NULL)`.
- CHECK `(state='APPLIED')=(applied_at IS NOT NULL)`.
- CHECK `currency ~ '^[A-Z]{3}$'`.
- CHECK `settlement_currency ~ '^[A-Z]{3}$'`.
- CHECK `state IN ('UNAPPLIED', 'APPLIED', 'RETURNED')`.

## refund_requests

Separa la decisión administrativa de la operación monetaria. Datos protegidos · solicitud y motivo. Alcance · comprador propio y supervisor. Lectura/escritura · media/baja. Permisos S/I/U/D · PA/PO/A/-.

| Campo             | PostgreSQL   | Obligatorio | Omisión             |
| ----------------- | ------------ | ----------- | ------------------- |
| `id` PK           | uuid         | Sí          | `gen_random_uuid()` |
| `order_id`        | uuid         | Sí          | —                   |
| `payment_id`      | uuid         | Sí          | —                   |
| `requested_by`    | uuid         | Sí          | —                   |
| `request_key`     | uuid         | Sí          | —                   |
| `amount_minor`    | bigint       | Sí          | —                   |
| `state`           | varchar(32)  | Sí          | `'REQUESTED'`       |
| `decided_by`      | uuid         | No          | —                   |
| `decided_at`      | timestamptz  | No          | —                   |
| `decision_reason` | varchar(180) | No          | —                   |
| `created_at`      | timestamptz  | Sí          | `clock_timestamp()` |

- `order_id,payment_id` → `acredit.payments(order_id,id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `requested_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `decided_by` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (requested_by,request_key)` para reintento de solicitud.
- `UNIQUE (id,payment_id)` para ejecución contra el cobro autorizado.
- `UNIQUE (order_id,id)` para unidades de la orden.
- `(created_at) WHERE state='REQUESTED'` para pendientes de decisión.
- CHECK `amount_minor>0`.
- CHECK `(state IN ('APPROVED','REJECTED'))=(decided_at IS NOT NULL)`.
- CHECK `(decided_at IS NULL)=(decided_by IS NULL) AND (decided_at IS NULL)=(decision_reason IS NULL)`.
- CHECK `decided_by IS NULL OR (decided_by<>requested_by AND decided_at>=created_at AND length(trim(decision_reason))>0)`.
- CHECK `state IN ('REQUESTED', 'APPROVED', 'REJECTED', 'WITHDRAWN')`.

## refund_units

Identifica exactamente los derechos e importes incluidos en la solicitud. Datos protegidos · vínculo con inscripción. Alcance · comprador propio y supervisor. Lectura/escritura · media/baja. Permisos S/I/U/D · PA/PO/-/-.

| Campo           | PostgreSQL  | Obligatorio | Omisión             |
| --------------- | ----------- | ----------- | ------------------- |
| `id` PK         | uuid        | Sí          | `gen_random_uuid()` |
| `order_id`      | uuid        | Sí          | —                   |
| `refund_id`     | uuid        | Sí          | —                   |
| `unit_id`       | uuid        | Sí          | —                   |
| `amount_minor`  | bigint      | Sí          | —                   |
| `cancel_ticket` | boolean     | Sí          | —                   |
| `created_at`    | timestamptz | Sí          | `clock_timestamp()` |

- `order_id,refund_id` → `acredit.refund_requests(order_id,id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `order_id,unit_id` → `acredit.order_units(order_id,id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (refund_id,unit_id)` para detalle de solicitud sin repetir unidad.
- `(unit_id)` para saldo por derecho.
- CHECK `amount_minor>=0`.

## payment_adjustments

Distingue devoluciones y controversias con movimiento compensatorio. Datos protegidos · historial financiero. Alcance · recibo propio o finanzas. Lectura/escritura · media/baja. Permisos S/I/U/D · PA/O/O/-.

| Campo          | PostgreSQL   | Obligatorio | Omisión             |
| -------------- | ------------ | ----------- | ------------------- |
| `id` PK        | uuid         | Sí          | `gen_random_uuid()` |
| `payment_id`   | uuid         | Sí          | —                   |
| `refund_id`    | uuid         | No          | —                   |
| `kind`         | varchar(32)  | Sí          | —                   |
| `amount_minor` | bigint       | Sí          | —                   |
| `request_ref`  | uuid         | Sí          | `gen_random_uuid()` |
| `external_ref` | varchar(180) | No          | —                   |
| `state`        | varchar(32)  | Sí          | `'PENDING'`         |
| `effective_at` | timestamptz  | No          | —                   |
| `actor_id`     | uuid         | No          | —                   |
| `reason`       | varchar(160) | Sí          | —                   |
| `created_at`   | timestamptz  | Sí          | `clock_timestamp()` |

- `payment_id` → `acredit.payments(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `refund_id,payment_id` → `acredit.refund_requests(id,payment_id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `actor_id` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (refund_id) WHERE refund_id IS NOT NULL AND state<>'FAILED'` para evitar dos ejecuciones de la misma aprobación.
- `UNIQUE (request_ref)` para idempotencia de solicitud.
- `UNIQUE (payment_id,external_ref)` para ajuste externo único por cargo.
- `(payment_id,state)` para saldo ajustable por cobro.
- CHECK `(refund_id IS NULL OR kind='REFUND')`.
- CHECK `amount_minor>0`.
- CHECK `(state='POSTED')=(effective_at IS NOT NULL)`.
- CHECK `kind IN ('REFUND', 'CHARGEBACK', 'REVERSAL')`.
- CHECK `state IN ('PENDING', 'POSTED', 'FAILED', 'UNKNOWN')`.

## payment_incidents

Retiene diferencias de conciliación hasta su resolución explícita. Datos protegidos · incidencias internas. Alcance · finanzas. Lectura/escritura · media/baja. Permisos S/I/U/D · A/O/A/-.

| Campo         | PostgreSQL   | Obligatorio | Omisión             |
| ------------- | ------------ | ----------- | ------------------- |
| `id` PK       | uuid         | Sí          | `gen_random_uuid()` |
| `payment_id`  | uuid         | No          | —                   |
| `webhook_id`  | uuid         | No          | —                   |
| `reason`      | varchar(80)  | Sí          | —                   |
| `state`       | varchar(32)  | Sí          | `'OPEN'`            |
| `resolved_by` | uuid         | No          | —                   |
| `resolved_at` | timestamptz  | No          | —                   |
| `outcome`     | varchar(240) | No          | —                   |
| `created_at`  | timestamptz  | Sí          | `clock_timestamp()` |

- `payment_id` → `acredit.payments(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `webhook_id` → `acredit.payment_webhooks(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `resolved_by` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (payment_id,reason) WHERE payment_id IS NOT NULL` para un caso por causa y pago.
- `UNIQUE (webhook_id,reason) WHERE webhook_id IS NOT NULL` para una incidencia por aviso y causa.
- `(created_at) WHERE state='OPEN'` para bandeja de conciliación.
- CHECK `num_nonnulls(payment_id,webhook_id)=1`.
- CHECK `(state='RESOLVED')=(resolved_at IS NOT NULL)`.
- CHECK `(resolved_at IS NULL)=(resolved_by IS NULL)`.
- CHECK `(resolved_at IS NULL)=(outcome IS NULL)`.
- CHECK `state IN ('OPEN', 'RESOLVED')`.

## tickets

Materializa un derecho por unidad con identidad pública independiente. Datos protegidos · derecho individual. Alcance · titular o puerta asignada. Lectura/escritura · alta/alta. Permisos S/I/U/D · PAK/O/OK/-.

| Campo                 | PostgreSQL   | Obligatorio | Omisión             |
| --------------------- | ------------ | ----------- | ------------------- |
| `id` PK               | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`            | uuid         | Sí          | —                   |
| `unit_id`             | uuid         | Sí          | —                   |
| `public_id`           | uuid         | Sí          | `gen_random_uuid()` |
| `state`               | varchar(32)  | Sí          | `'VALID'`           |
| `used_at`             | timestamptz  | No          | —                   |
| `cancelled_at`        | timestamptz  | No          | —                   |
| `cancellation_reason` | varchar(160) | No          | —                   |
| `created_at`          | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id,unit_id` → `acredit.order_units(event_id,id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (unit_id)` para una emisión por unidad.
- `UNIQUE (public_id)` para localización pública sin privilegios.
- `UNIQUE (event_id,id)` para alcance de control.
- `(event_id,state)` para conteos de derechos.
- CHECK `(state='USED')=(used_at IS NOT NULL)`.
- CHECK `(state='CANCELLED')=(cancelled_at IS NOT NULL)`.
- CHECK `(cancelled_at IS NULL)=(cancellation_reason IS NULL)`.
- CHECK `state IN ('VALID', 'BLOCKED', 'USED', 'CANCELLED')`.

## ticket_credentials

Rota QR y código alternativo como un par por entrada. Datos protegidos · credenciales protegidas. Alcance · solo servicio de emisión y validación. Lectura/escritura · alta/media. Permisos S/I/U/D · OK/O/O/-.

| Campo           | PostgreSQL  | Obligatorio | Omisión             |
| --------------- | ----------- | ----------- | ------------------- |
| `id` PK         | uuid        | Sí          | `gen_random_uuid()` |
| `ticket_id`     | uuid        | Sí          | —                   |
| `generation`    | integer     | Sí          | —                   |
| `qr_digest`     | bytea       | Sí          | —                   |
| `manual_digest` | bytea       | Sí          | —                   |
| `material_enc`  | bytea       | No          | —                   |
| `revoked_at`    | timestamptz | No          | —                   |
| `created_at`    | timestamptz | Sí          | `clock_timestamp()` |

- `ticket_id` → `acredit.tickets(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (ticket_id,generation)` para historial de versiones.
- `UNIQUE (ticket_id) WHERE revoked_at IS NULL` para un par vigente.
- `UNIQUE (qr_digest)` para búsqueda QR.
- `UNIQUE (manual_digest)` para búsqueda manual.
- CHECK `(revoked_at IS NULL OR revoked_at>=created_at) AND qr_digest<>manual_digest AND generation>0 AND octet_length(qr_digest)=32 AND octet_length(manual_digest)=32`.
- CHECK `revoked_at IS NOT NULL OR material_enc IS NOT NULL`.

## checkins

Distingue intentos, ingreso efectivo y reversión por supervisor. Datos protegidos · presencia y operador. Alcance · puerta asignada o supervisor. Lectura/escritura · alta/alta. Permisos S/I/U/D · AK/K/A/-.

| Campo         | PostgreSQL   | Obligatorio | Omisión             |
| ------------- | ------------ | ----------- | ------------------- |
| `id` PK       | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`    | uuid         | Sí          | —                   |
| `ticket_id`   | uuid         | No          | —                   |
| `operator_id` | uuid         | Sí          | —                   |
| `method`      | varchar(32)  | Sí          | —                   |
| `result`      | varchar(32)  | Sí          | —                   |
| `request_id`  | uuid         | Sí          | —                   |
| `reversed_at` | timestamptz  | No          | —                   |
| `reversed_by` | uuid         | No          | —                   |
| `reason`      | varchar(160) | No          | —                   |
| `created_at`  | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,ticket_id` → `acredit.tickets(event_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `operator_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `reversed_by` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (operator_id,request_id)` para repetición de lectura.
- `UNIQUE (ticket_id) WHERE result='ADMITTED' AND reversed_at IS NULL` para un ingreso sin revertir.
- `(event_id,created_at,id)` para serie de puerta.
- CHECK `(ticket_id IS NULL)=(result IN ('INVALID','WRONG_EVENT','DENIED'))`.
- CHECK `reversed_at IS NULL OR reversed_at>=created_at`.
- CHECK `reversed_at IS NULL OR result='ADMITTED'`.
- CHECK `(reversed_at IS NULL)=(reversed_by IS NULL) AND (reversed_at IS NULL)=(reason IS NULL)`.
- CHECK `method IN ('QR', 'MANUAL')`.
- CHECK `result IN ('ADMITTED', 'USED', 'CANCELLED', 'BLOCKED', 'INVALID', 'WRONG_EVENT', 'DENIED')`.

## notifications

Representa la tarea duradera para un canal y una entrega. Datos protegidos · estado de entrega. Alcance · titular ve estado y worker procesa. Lectura/escritura · media/alta. Permisos S/I/U/D · PAW/O/W/-.

| Campo           | PostgreSQL  | Obligatorio | Omisión             |
| --------------- | ----------- | ----------- | ------------------- |
| `id` PK         | uuid        | Sí          | `gen_random_uuid()` |
| `order_id`      | uuid        | Sí          | —                   |
| `channel`       | varchar(32) | Sí          | —                   |
| `purpose`       | varchar(32) | Sí          | —                   |
| `generation`    | integer     | Sí          | `1`                 |
| `state`         | varchar(32) | Sí          | `'QUEUED'`          |
| `next_at`       | timestamptz | Sí          | `clock_timestamp()` |
| `lease_until`   | timestamptz | No          | —                   |
| `lease_id`      | uuid        | No          | —                   |
| `attempt_count` | integer     | Sí          | `0`                 |
| `max_attempts`  | integer     | Sí          | `6`                 |
| `sent_at`       | timestamptz | No          | —                   |
| `delivered_at`  | timestamptz | No          | —                   |
| `created_at`    | timestamptz | Sí          | `clock_timestamp()` |

- `order_id` → `acredit.orders(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (order_id,channel,purpose,generation)` para una intención por entrega.
- `(next_at,id) WHERE state IN ('QUEUED','RETRY','SENDING')` para tareas pendientes o abandonadas.
- CHECK `(delivered_at IS NULL OR delivered_at>=sent_at) AND generation>0 AND attempt_count>=0 AND max_attempts>0 AND attempt_count<=max_attempts`.
- CHECK `(state='DELIVERED')=(delivered_at IS NOT NULL)`.
- CHECK `state NOT IN ('SENT','DELIVERED') OR sent_at IS NOT NULL`.
- CHECK `(state='SENDING')=(lease_until IS NOT NULL) AND (lease_id IS NULL)=(lease_until IS NULL)`.
- CHECK `channel IN ('EMAIL', 'WHATSAPP')`.
- CHECK `purpose IN ('PURCHASE', 'REISSUE', 'CANCELLATION', 'REFUND')`.
- CHECK `state IN ('QUEUED', 'SENDING', 'SENT', 'DELIVERED', 'RETRY', 'UNKNOWN', 'FAILED')`.

## notification_attempts

Registra resultados técnicos por intento sin copiar el mensaje. Datos protegidos · referencia de entrega. Alcance · worker o soporte. Lectura/escritura · media/alta. Permisos S/I/U/D · AW/W/W/T.

| Campo             | PostgreSQL   | Obligatorio | Omisión             |
| ----------------- | ------------ | ----------- | ------------------- |
| `id` PK           | uuid         | Sí          | `gen_random_uuid()` |
| `notification_id` | uuid         | Sí          | —                   |
| `attempt_no`      | integer      | Sí          | —                   |
| `provider`        | varchar(48)  | Sí          | —                   |
| `remote_id`       | varchar(180) | No          | —                   |
| `outcome`         | varchar(32)  | Sí          | —                   |
| `error_code`      | varchar(64)  | No          | —                   |
| `finished_at`     | timestamptz  | No          | —                   |
| `created_at`      | timestamptz  | Sí          | `clock_timestamp()` |

- `notification_id` → `acredit.notifications(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (notification_id,attempt_no)` para orden de reintentos.
- `(provider,remote_id) WHERE remote_id IS NOT NULL` para confirmaciones del canal.
- CHECK `attempt_no>0`.
- CHECK `(outcome='STARTED')=(finished_at IS NULL)`.
- CHECK `outcome IN ('STARTED', 'ACCEPTED', 'REJECTED', 'UNKNOWN')`.

## report_share_links

Autoriza un destinatario y subconjunto concreto de métricas. Datos protegidos · destinatario y alcance. Alcance · administrador y canje controlado. Lectura/escritura · media/baja. Permisos S/I/U/D · AH/A/A/-.

| Campo           | PostgreSQL   | Obligatorio | Omisión             |
| --------------- | ------------ | ----------- | ------------------- |
| `id` PK         | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`      | uuid         | Sí          | —                   |
| `label`         | varchar(120) | Sí          | —                   |
| `recipient_enc` | bytea        | No          | —                   |
| `token_digest`  | bytea        | Sí          | —                   |
| `capabilities`  | jsonb        | Sí          | —                   |
| `created_by`    | uuid         | Sí          | —                   |
| `expires_at`    | timestamptz  | Sí          | —                   |
| `revoked_at`    | timestamptz  | No          | —                   |
| `revoked_by`    | uuid         | No          | —                   |
| `version`       | integer      | Sí          | `1`                 |
| `created_at`    | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `created_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `revoked_by` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,id)` para impedir cruces en accesos.
- `UNIQUE (token_digest)` para buscar por huella.
- `(event_id,created_at)` para listado de enlaces por evento.
- CHECK `(revoked_at IS NULL OR revoked_at>=created_at) AND octet_length(token_digest)=32 AND version>0 AND expires_at>created_at`.
- CHECK `recipient_enc IS NOT NULL OR revoked_at IS NOT NULL`.
- CHECK `(revoked_at IS NULL)=(revoked_by IS NULL)`.
- CHECK `jsonb_typeof(capabilities)='object'`.

## report_access_sessions

Aísla cada desafío y sesión verificada del enlace. Datos protegidos · desafío y sesión. Alcance · únicamente canje y lectura privada. Lectura/escritura · alta/media. Permisos S/I/U/D · H/H/H/T.

| Campo                  | PostgreSQL  | Obligatorio | Omisión             |
| ---------------------- | ----------- | ----------- | ------------------- |
| `id` PK                | uuid        | Sí          | `gen_random_uuid()` |
| `link_id`              | uuid        | Sí          | —                   |
| `link_version`         | integer     | Sí          | —                   |
| `session_digest`       | bytea       | Sí          | —                   |
| `challenge_digest`     | bytea       | No          | —                   |
| `attempts`             | integer     | Sí          | `0`                 |
| `challenge_expires_at` | timestamptz | Sí          | —                   |
| `verified_at`          | timestamptz | No          | —                   |
| `expires_at`           | timestamptz | Sí          | —                   |
| `revoked_at`           | timestamptz | No          | —                   |
| `created_at`           | timestamptz | Sí          | `clock_timestamp()` |

- `link_id` → `acredit.report_share_links(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (session_digest)` para validación por solicitud.
- `(link_id) WHERE revoked_at IS NULL` para revocar sesiones.
- `(expires_at)` para limpieza de sesiones.
- CHECK `octet_length(session_digest)=32 AND attempts>=0 AND (challenge_digest IS NULL OR challenge_digest<>session_digest) AND link_version>0`.
- CHECK `created_at<challenge_expires_at AND challenge_expires_at<=expires_at`.
- CHECK `(verified_at IS NULL AND revoked_at IS NULL AND challenge_digest IS NOT NULL AND octet_length(challenge_digest)=32) OR (challenge_digest IS NULL AND (verified_at IS NOT NULL OR revoked_at IS NOT NULL))`.
- CHECK `verified_at IS NULL OR (verified_at>=created_at AND verified_at<challenge_expires_at)`.

## report_access_logs

Separa la telemetría de informes del historial comercial. Datos protegidos · actividad privada. Alcance · seguridad por evento. Lectura/escritura · baja/alta. Permisos S/I/U/D · A/H/-/T.

| Campo          | PostgreSQL  | Obligatorio | Omisión             |
| -------------- | ----------- | ----------- | ------------------- |
| `id` PK        | uuid        | Sí          | `gen_random_uuid()` |
| `event_id`     | uuid        | Sí          | —                   |
| `link_id`      | uuid        | No          | —                   |
| `viewer_id`    | uuid        | No          | —                   |
| `action`       | varchar(32) | Sí          | —                   |
| `result`       | varchar(32) | Sí          | —                   |
| `request_id`   | uuid        | Sí          | —                   |
| `scope_digest` | bytea       | Sí          | —                   |
| `created_at`   | timestamptz | Sí          | `clock_timestamp()` |

- `event_id` → `acredit.events(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,link_id` → `acredit.report_share_links(event_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `viewer_id` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `(event_id,created_at,id)` para auditar consultas y exportación.
- `(created_at)` para purga por plazo.
- CHECK `num_nonnulls(link_id,viewer_id)=1 AND octet_length(scope_digest)=32`.
- CHECK `action IN ('CHALLENGE', 'VERIFY', 'READ', 'EXPORT')`.
- CHECK `result IN ('ALLOWED', 'DENIED', 'LIMITED')`.

## command_receipts

Distingue reintentos de nuevos comandos con huella y resultado mínimo. Datos protegidos · claves de operación. Alcance · servicio del actor actual. Lectura/escritura · alta/alta. Permisos S/I/U/D · O/O/O/T.

| Campo          | PostgreSQL  | Obligatorio | Omisión             |
| -------------- | ----------- | ----------- | ------------------- |
| `id` PK        | uuid        | Sí          | `gen_random_uuid()` |
| `actor_id`     | uuid        | Sí          | —                   |
| `operation`    | varchar(64) | Sí          | —                   |
| `command_key`  | uuid        | Sí          | —                   |
| `input_digest` | bytea       | Sí          | —                   |
| `resource_id`  | uuid        | Sí          | —                   |
| `result_code`  | varchar(48) | Sí          | —                   |
| `expires_at`   | timestamptz | Sí          | —                   |
| `created_at`   | timestamptz | Sí          | `clock_timestamp()` |

- `actor_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (actor_id,operation,command_key)` para un resultado por intención.
- `(expires_at)` para depuración por ventana.
- CHECK `octet_length(input_digest)=32 AND expires_at>created_at`.

## audit_entries

Registra actor, motivo y cambio permitido de solo por inserción. Datos protegidos · trazabilidad restringida. Alcance · auditor interno y anexado limitado. Lectura/escritura · baja/alta. Permisos S/I/U/D · A/L/-/T.

| Campo             | PostgreSQL   | Obligatorio | Omisión             |
| ----------------- | ------------ | ----------- | ------------------- |
| `id` PK           | uuid         | Sí          | `gen_random_uuid()` |
| `organization_id` | uuid         | No          | —                   |
| `event_id`        | uuid         | No          | —                   |
| `actor_id`        | uuid         | No          | —                   |
| `service`         | varchar(60)  | No          | —                   |
| `action`          | varchar(80)  | Sí          | —                   |
| `resource_type`   | varchar(64)  | Sí          | —                   |
| `resource_id`     | uuid         | Sí          | —                   |
| `request_id`      | uuid         | Sí          | —                   |
| `result`          | varchar(32)  | Sí          | —                   |
| `reason`          | varchar(180) | No          | —                   |
| `before_data`     | jsonb        | No          | —                   |
| `after_data`      | jsonb        | No          | —                   |
| `created_at`      | timestamptz  | Sí          | `clock_timestamp()` |

- `organization_id` → `acredit.organizations(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `organization_id,event_id` → `acredit.events(organization_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `actor_id` → `acredit.profiles(id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `(event_id,created_at,id)` para línea de tiempo del evento.
- `(resource_type,resource_id,created_at)` para reconstruir cambios.
- `(created_at)` para archivo de auditoría.
- CHECK `num_nonnulls(actor_id,service)=1`.
- CHECK `event_id IS NULL OR organization_id IS NOT NULL`.
- CHECK `jsonb_typeof(before_data)='object'`.
- CHECK `jsonb_typeof(after_data)='object'`.
- CHECK `result IN ('OK', 'DENIED', 'ERROR')`.

## cash_movements

Registra entregas y correcciones de efectivo sin volver a registrar la venta. Datos protegidos · rendición interna. Alcance · caja propia y supervisor. Lectura/escritura · media/baja. Permisos S/I/U/D · AR/A/-/-.

| Campo               | PostgreSQL   | Obligatorio | Omisión             |
| ------------------- | ------------ | ----------- | ------------------- |
| `id` PK             | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`          | uuid         | Sí          | —                   |
| `currency`          | varchar(3)   | Sí          | —                   |
| `representative_id` | uuid         | Sí          | —                   |
| `receiver_id`       | uuid         | Sí          | —                   |
| `delivered_by`      | uuid         | Sí          | —                   |
| `kind`              | varchar(32)  | Sí          | —                   |
| `amount_minor`      | bigint       | Sí          | —                   |
| `difference_minor`  | bigint       | Sí          | —                   |
| `reference`         | uuid         | Sí          | —                   |
| `correction_of`     | uuid         | No          | —                   |
| `received_at`       | timestamptz  | Sí          | —                   |
| `note`              | varchar(240) | No          | —                   |
| `created_at`        | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id,currency` → `acredit.events(id,currency)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `representative_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `receiver_id` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `delivered_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,currency,representative_id,correction_of` → `acredit.cash_movements(event_id,currency,representative_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (reference)` para un recibo por entrega.
- `UNIQUE (event_id,currency,representative_id,id)` para corregir solo en la misma caja.
- `(event_id,representative_id,received_at)` para saldo por jornada.
- CHECK `receiver_id<>delivered_by AND receiver_id<>representative_id`.
- CHECK `(kind='HANDOVER' AND amount_minor>0 AND correction_of IS NULL) OR (kind='CORRECTION' AND amount_minor<>0 AND correction_of IS NOT NULL AND correction_of<>id AND note IS NOT NULL)`.
- CHECK `currency ~ '^[A-Z]{3}$'`.
- CHECK `kind IN ('HANDOVER', 'CORRECTION')`.

## settlement_entries

Registra partidas de liquidación adicionales sin duplicar ventas ni devoluciones. Datos protegidos · liquidación y retenciones. Alcance · finanzas internas. Lectura/escritura · media/media. Permisos S/I/U/D · A/AO/-/-.

| Campo            | PostgreSQL   | Obligatorio | Omisión             |
| ---------------- | ------------ | ----------- | ------------------- |
| `id` PK          | uuid         | Sí          | `gen_random_uuid()` |
| `event_id`       | uuid         | Sí          | —                   |
| `currency`       | varchar(3)   | Sí          | —                   |
| `terms_revision` | integer      | Sí          | —                   |
| `order_id`       | uuid         | No          | —                   |
| `kind`           | varchar(32)  | Sí          | —                   |
| `amount_minor`   | bigint       | Sí          | —                   |
| `source_key`     | varchar(160) | Sí          | —                   |
| `posted_at`      | timestamptz  | Sí          | —                   |
| `posted_by`      | uuid         | Sí          | —                   |
| `reason`         | varchar(180) | Sí          | —                   |
| `created_at`     | timestamptz  | Sí          | `clock_timestamp()` |

- `event_id,currency` → `acredit.events(id,currency)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,terms_revision` → `acredit.commercial_terms(event_id,revision)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `event_id,order_id` → `acredit.orders(event_id,id)` · 0..1 padre · 0..N hijas · DELETE RESTRICT.
- `posted_by` → `acredit.profiles(id)` · 1 padre · 0..N hijas · DELETE RESTRICT.
- `UNIQUE (event_id,source_key)` para unicidad del hecho de origen.
- `UNIQUE (event_id) WHERE kind='EVENT_FEE'` para una cuota fija por evento.
- `UNIQUE (order_id) WHERE kind='PLATFORM_COMMISSION'` para una comisión consolidada por orden.
- `(event_id,posted_at)` para liquidación por fecha.
- CHECK `amount_minor<>0 AND (kind='ADJUSTMENT' OR amount_minor>0)`.
- CHECK `(kind<>'PLATFORM_COMMISSION' OR order_id IS NOT NULL) AND (kind<>'EVENT_FEE' OR order_id IS NULL)`.
- CHECK `length(trim(source_key))>0 AND length(trim(reason))>0`.
- CHECK `currency ~ '^[A-Z]{3}$'`.
- CHECK `kind IN ('PLATFORM_COMMISSION', 'EVENT_FEE', 'WITHHOLDING', 'ADJUSTMENT', 'PAYOUT')`.
