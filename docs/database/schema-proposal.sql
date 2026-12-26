-- Fase 2A. Propuesta de revisión. No instalar ni ejecutar como migración.
-- Requisitos externos: auth.users(id uuid PK), gen_random_uuid() y btree_gist visible.
-- Sin usuarios, políticas ni semillas. Triggers de laboratorio sin privilegios públicos.
BEGIN;
CREATE SCHEMA acredit;

CREATE TABLE acredit.organizations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  trade_name varchar(160) NOT NULL,
  legal_name varchar(240),
  tax_enc bytea,
  country varchar(2) NOT NULL,
  contact_enc bytea NOT NULL,
  state varchar(32) DEFAULT 'ACTIVE' NOT NULL,
  notes_enc bytea,
  updated_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  CHECK (length(trim(trade_name))>0),
  CHECK (country ~ '^[A-Z]{2}$'),
  CHECK (state IN ('ACTIVE', 'SUSPENDED', 'ARCHIVED'))
);
ALTER TABLE acredit.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.organizations FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.profiles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  auth_id uuid,
  first_name varchar(100),
  last_name varchar(100),
  phone_enc bytea,
  country varchar(2),
  state varchar(32) DEFAULT 'ACTIVE' NOT NULL,
  updated_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (auth_id),
  FOREIGN KEY (auth_id) REFERENCES auth.users (id) ON DELETE SET NULL ON UPDATE RESTRICT,
  CHECK (state <> 'ANONYMIZED' OR (auth_id IS NULL AND first_name IS NULL AND last_name IS NULL AND phone_enc IS NULL AND country IS NULL)),
  CHECK (country ~ '^[A-Z]{2}$'),
  CHECK (state IN ('ACTIVE', 'SUSPENDED', 'ANONYMIZED'))
);
ALTER TABLE acredit.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.profiles FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.memberships (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  assigned_by uuid NOT NULL,
  ended_at timestamptz,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (organization_id,profile_id),
  FOREIGN KEY (organization_id) REFERENCES acredit.organizations (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (profile_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (assigned_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (ended_at IS NULL OR ended_at>=created_at)
);
CREATE INDEX memberships_ix1 ON acredit.memberships (profile_id);
ALTER TABLE acredit.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.memberships FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.global_roles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id uuid NOT NULL,
  role_code varchar(32) NOT NULL,
  capabilities jsonb NOT NULL,
  assigned_by uuid,
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (assigned_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (revoked_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((revoked_at IS NULL)=(revoked_by IS NULL) AND (expires_at IS NULL OR expires_at>created_at) AND (revoked_at IS NULL OR revoked_at>=created_at)),
  CHECK (assigned_by IS NOT NULL OR role_code IN ('CUSTOMER','SUPER_ADMIN')),
  CHECK (jsonb_typeof(capabilities)='object'),
  CHECK (role_code IN ('SUPER_ADMIN', 'ADMIN', 'CUSTOMER'))
);
CREATE UNIQUE INDEX global_roles_ix1 ON acredit.global_roles (profile_id,role_code) WHERE revoked_at IS NULL;
ALTER TABLE acredit.global_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.global_roles FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.events (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid NOT NULL,
  public_id uuid DEFAULT gen_random_uuid() NOT NULL,
  slug varchar(140) NOT NULL,
  title varchar(200) NOT NULL,
  description text NOT NULL,
  category varchar(80) NOT NULL,
  content jsonb NOT NULL,
  media jsonb NOT NULL,
  mode varchar(32) NOT NULL,
  country varchar(2),
  region varchar(100),
  city varchar(120),
  venue varchar(180),
  address varchar(300),
  time_zone varchar(80) NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  sales_open timestamptz NOT NULL,
  sales_close timestamptz NOT NULL,
  entry_open timestamptz NOT NULL,
  entry_close timestamptz NOT NULL,
  currency varchar(3) NOT NULL,
  purchase_limit integer NOT NULL,
  hold_seconds integer DEFAULT 900 NOT NULL,
  unique_document boolean DEFAULT false NOT NULL,
  payment_config jsonb NOT NULL,
  entry_config jsonb NOT NULL,
  communication_config jsonb NOT NULL,
  state varchar(32) DEFAULT 'DRAFT' NOT NULL,
  capacity integer NOT NULL,
  held integer DEFAULT 0 NOT NULL,
  allocated integer DEFAULT 0 NOT NULL,
  blocked integer DEFAULT 0 NOT NULL,
  version bigint DEFAULT 1 NOT NULL,
  created_by uuid NOT NULL,
  updated_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (id,currency),
  UNIQUE (slug),
  UNIQUE (public_id),
  UNIQUE (organization_id,id),
  FOREIGN KEY (organization_id) REFERENCES acredit.organizations (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CHECK (starts_at<ends_at AND sales_open<sales_close AND entry_open<entry_close),
  CHECK (purchase_limit>0 AND hold_seconds>0 AND version>0),
  CHECK ((capacity IS NULL OR capacity>=0) AND held>=0 AND allocated>=0 AND blocked>=0 AND (capacity IS NULL OR held::bigint+allocated+blocked<=capacity)),
  CHECK (jsonb_typeof(content)='object'),
  CHECK (jsonb_typeof(media)='object'),
  CHECK (country ~ '^[A-Z]{2}$'),
  CHECK (currency ~ '^[A-Z]{3}$'),
  CHECK (jsonb_typeof(payment_config)='object'),
  CHECK (jsonb_typeof(entry_config)='object'),
  CHECK (jsonb_typeof(communication_config)='object'),
  CHECK (mode IN ('IN_PERSON', 'ONLINE', 'HYBRID')),
  CHECK (state IN ('DRAFT', 'PUBLISHED', 'PAUSED', 'CANCELLED', 'COMPLETED', 'ARCHIVED'))
);
CREATE INDEX events_ix1 ON acredit.events (organization_id,starts_at);
CREATE INDEX events_ix2 ON acredit.events (starts_at,id) WHERE state='PUBLISHED';
ALTER TABLE acredit.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.events FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.event_access (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  role_code varchar(32) NOT NULL,
  capabilities jsonb NOT NULL,
  contact_enc bytea,
  assigned_by uuid NOT NULL,
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (profile_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (assigned_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (revoked_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((revoked_at IS NULL)=(revoked_by IS NULL) AND (expires_at IS NULL OR expires_at>created_at) AND (revoked_at IS NULL OR revoked_at>=created_at)),
  CHECK (contact_enc IS NULL OR role_code='REPRESENTATIVE'),
  CHECK (jsonb_typeof(capabilities)='object'),
  CHECK (role_code IN ('EVENT_VIEWER', 'REPRESENTATIVE', 'ACCREDITATION_STAFF'))
);
CREATE UNIQUE INDEX event_access_ix1 ON acredit.event_access (event_id,profile_id,role_code) WHERE revoked_at IS NULL;
CREATE INDEX event_access_ix2 ON acredit.event_access (profile_id,event_id) WHERE revoked_at IS NULL;
ALTER TABLE acredit.event_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.event_access FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.form_versions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  revision integer NOT NULL,
  definition jsonb NOT NULL,
  published_at timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (event_id,revision),
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (revision>0),
  CHECK (jsonb_typeof(definition)='object')
);
ALTER TABLE acredit.form_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.form_versions FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.ticket_types (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  name varchar(100) NOT NULL,
  description text,
  enabled boolean DEFAULT true NOT NULL,
  position integer DEFAULT 0 NOT NULL,
  purchase_limit integer,
  rules jsonb NOT NULL,
  base_minor bigint NOT NULL,
  capacity integer,
  held integer DEFAULT 0 NOT NULL,
  allocated integer DEFAULT 0 NOT NULL,
  blocked integer DEFAULT 0 NOT NULL,
  updated_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (event_id,id),
  UNIQUE (event_id,name),
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((capacity IS NULL OR capacity>=0) AND held>=0 AND allocated>=0 AND blocked>=0 AND (capacity IS NULL OR held::bigint+allocated+blocked<=capacity)),
  CHECK (base_minor>=0 AND (purchase_limit IS NULL OR purchase_limit>0)),
  CHECK (length(trim(name))>0),
  CHECK (jsonb_typeof(rules)='object')
);
ALTER TABLE acredit.ticket_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.ticket_types FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.price_stages (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  type_id uuid NOT NULL,
  name varchar(100) NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  price_minor bigint NOT NULL,
  enabled boolean DEFAULT true NOT NULL,
  capacity integer,
  held integer DEFAULT 0 NOT NULL,
  allocated integer DEFAULT 0 NOT NULL,
  blocked integer DEFAULT 0 NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (event_id,type_id,id),
  FOREIGN KEY (event_id,type_id) REFERENCES acredit.ticket_types (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((capacity IS NULL OR capacity>=0) AND held>=0 AND allocated>=0 AND blocked>=0 AND (capacity IS NULL OR held::bigint+allocated+blocked<=capacity)),
  CHECK (starts_at<ends_at AND price_minor>=0),
  EXCLUDE USING gist (type_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (enabled)
);
ALTER TABLE acredit.price_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.price_stages FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.inventory_blocks (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  type_id uuid,
  stage_id uuid,
  quantity integer NOT NULL,
  reason varchar(180) NOT NULL,
  actor_id uuid NOT NULL,
  expires_at timestamptz,
  released_at timestamptz,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,type_id) REFERENCES acredit.ticket_types (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,type_id,stage_id) REFERENCES acredit.price_stages (event_id,type_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (actor_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (quantity>0 AND (stage_id IS NULL OR type_id IS NOT NULL)),
  CHECK (expires_at IS NULL OR expires_at>created_at),
  CHECK (released_at IS NULL OR released_at>=created_at)
);
CREATE INDEX inventory_blocks_ix1 ON acredit.inventory_blocks (event_id,expires_at) WHERE released_at IS NULL;
ALTER TABLE acredit.inventory_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.inventory_blocks FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.commercial_terms (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  revision integer NOT NULL,
  rate_ppm integer NOT NULL,
  unit_minor bigint NOT NULL,
  event_minor bigint NOT NULL,
  fee_payer varchar(32) NOT NULL,
  basis varchar(32) NOT NULL,
  policy jsonb NOT NULL,
  effective_at timestamptz NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (event_id,revision),
  UNIQUE (event_id,effective_at),
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (revision>0 AND rate_ppm BETWEEN 0 AND 1000000 AND unit_minor>=0 AND event_minor>=0),
  CHECK (jsonb_typeof(policy)='object'),
  CHECK (fee_payer IN ('BUYER', 'ORGANIZER', 'SPLIT')),
  CHECK (basis IN ('NOMINAL', 'DISCOUNTED'))
);
ALTER TABLE acredit.commercial_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.commercial_terms FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.orders (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  buyer_id uuid NOT NULL,
  buyer_enc bytea,
  form_revision integer NOT NULL,
  reference uuid DEFAULT gen_random_uuid() NOT NULL,
  terms_revision integer,
  origin varchar(32) NOT NULL,
  state varchar(32) DEFAULT 'OPEN' NOT NULL,
  reservation_state varchar(32) DEFAULT 'ACTIVE' NOT NULL,
  expires_at timestamptz NOT NULL,
  reservation_closed_at timestamptz,
  currency varchar(3) NOT NULL,
  subtotal_minor bigint NOT NULL,
  discount_minor bigint DEFAULT 0 NOT NULL,
  fee_minor bigint DEFAULT 0 NOT NULL,
  total_minor bigint NOT NULL,
  event_snapshot jsonb NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (event_id,id),
  UNIQUE (reference),
  FOREIGN KEY (event_id,currency) REFERENCES acredit.events (id,currency) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,terms_revision) REFERENCES acredit.commercial_terms (event_id,revision) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,form_revision) REFERENCES acredit.form_versions (event_id,revision) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (buyer_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (subtotal_minor>=0 AND discount_minor BETWEEN 0 AND subtotal_minor AND fee_minor>=0 AND total_minor=subtotal_minor-discount_minor+fee_minor),
  CHECK (expires_at>created_at),
  CHECK ((reservation_state='ACTIVE')=(reservation_closed_at IS NULL)),
  CHECK ((state='OPEN' AND reservation_state='ACTIVE') OR (state='FULFILLED' AND reservation_state='CONVERTED') OR (state='CANCELLED' AND reservation_state IN ('EXPIRED','CANCELLED','CONVERTED'))),
  CHECK (origin<>'COURTESY' OR total_minor=0),
  CHECK (state<>'OPEN' OR buyer_enc IS NOT NULL),
  CHECK (reservation_state<>'CONVERTED' OR reservation_closed_at<expires_at),
  CHECK (reservation_state<>'EXPIRED' OR reservation_closed_at>=expires_at),
  CHECK (currency ~ '^[A-Z]{3}$'),
  CHECK (jsonb_typeof(event_snapshot)='object'),
  CHECK (origin IN ('WEB', 'DESK', 'COURTESY')),
  CHECK (state IN ('OPEN', 'FULFILLED', 'CANCELLED')),
  CHECK (reservation_state IN ('ACTIVE', 'CONVERTED', 'EXPIRED', 'CANCELLED'))
);
CREATE INDEX orders_ix1 ON acredit.orders (buyer_id,created_at,id);
CREATE INDEX orders_ix2 ON acredit.orders (event_id,expires_at) WHERE reservation_state='ACTIVE';
CREATE INDEX orders_ix3 ON acredit.orders (expires_at,id) WHERE reservation_state='ACTIVE';
CREATE INDEX orders_ix4 ON acredit.orders (event_id,created_at,id);
ALTER TABLE acredit.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.orders FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.order_units (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  order_id uuid NOT NULL,
  type_id uuid NOT NULL,
  stage_id uuid,
  client_unit_id uuid NOT NULL,
  type_label varchar(100) NOT NULL,
  stage_label varchar(100),
  state varchar(32) DEFAULT 'HELD' NOT NULL,
  attendee_enc bytea,
  issuer varchar(2),
  document_kind varchar(40),
  document_tag bytea,
  answers_enc bytea,
  origin_country varchar(2),
  subtotal_minor bigint NOT NULL,
  discount_minor bigint DEFAULT 0 NOT NULL,
  fee_minor bigint DEFAULT 0 NOT NULL,
  total_minor bigint NOT NULL,
  released_at timestamptz,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (order_id,id),
  UNIQUE (order_id,client_unit_id),
  UNIQUE (event_id,id),
  FOREIGN KEY (event_id,order_id) REFERENCES acredit.orders (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,type_id) REFERENCES acredit.ticket_types (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,type_id,stage_id) REFERENCES acredit.price_stages (event_id,type_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (subtotal_minor>=0 AND discount_minor BETWEEN 0 AND subtotal_minor AND fee_minor>=0 AND total_minor=subtotal_minor-discount_minor+fee_minor),
  CHECK ((state='RELEASED')=(released_at IS NOT NULL)),
  CHECK (state='RELEASED' OR attendee_enc IS NOT NULL),
  CHECK (document_tag IS NULL OR (issuer IS NOT NULL AND document_kind IS NOT NULL AND octet_length(document_tag)=32)),
  CHECK ((stage_id IS NULL)=(stage_label IS NULL)),
  CHECK (length(trim(type_label))>0),
  CHECK (issuer ~ '^[A-Z]{2}$'),
  CHECK (origin_country ~ '^[A-Z]{2}$'),
  CHECK (state IN ('HELD', 'ALLOCATED', 'RELEASED'))
);
CREATE UNIQUE INDEX order_units_ix1 ON acredit.order_units (event_id,issuer,document_kind,document_tag) WHERE document_tag IS NOT NULL AND state IN ('HELD','ALLOCATED');
CREATE INDEX order_units_ix2 ON acredit.order_units (event_id,type_id,stage_id,state);
ALTER TABLE acredit.order_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.order_units FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.payment_attempts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid NOT NULL,
  rail varchar(32) NOT NULL,
  provider varchar(48) NOT NULL,
  account_ref varchar(100) NOT NULL,
  request_ref uuid DEFAULT gen_random_uuid() NOT NULL,
  representative_id uuid,
  state varchar(32) DEFAULT 'CREATED' NOT NULL,
  updated_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (request_ref),
  UNIQUE (order_id,id,provider,account_ref),
  FOREIGN KEY (order_id) REFERENCES acredit.orders (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (representative_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((rail='CASH')=(representative_id IS NOT NULL)),
  CHECK (length(trim(account_ref))>0 AND length(trim(provider))>0),
  CHECK (rail IN ('DIGITAL', 'CASH')),
  CHECK (state IN ('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'UNKNOWN'))
);
CREATE UNIQUE INDEX payment_attempts_ix1 ON acredit.payment_attempts (order_id) WHERE state IN ('CREATED','PENDING','UNKNOWN');
CREATE INDEX payment_attempts_ix2 ON acredit.payment_attempts (representative_id,created_at) WHERE representative_id IS NOT NULL;
CREATE INDEX payment_attempts_ix3 ON acredit.payment_attempts (updated_at) WHERE state IN ('PENDING','UNKNOWN');
ALTER TABLE acredit.payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.payment_attempts FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.payment_webhooks (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  provider varchar(48) NOT NULL,
  account_ref varchar(100) NOT NULL,
  message_ref varchar(180) NOT NULL,
  operation_ref varchar(180) NOT NULL,
  payload_digest bytea NOT NULL,
  state varchar(32) DEFAULT 'RECEIVED' NOT NULL,
  processed_at timestamptz,
  next_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  attempts integer DEFAULT 0 NOT NULL,
  lease_until timestamptz,
  lease_id uuid,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (provider,account_ref,message_ref),
  CHECK ((state='PROCESSED')=(processed_at IS NOT NULL) AND attempts>=0 AND octet_length(payload_digest)=32),
  CHECK ((state='PROCESSING')=(lease_until IS NOT NULL) AND (lease_id IS NULL)=(lease_until IS NULL)),
  CHECK (state IN ('RECEIVED', 'PROCESSING', 'PROCESSED', 'REVIEW', 'RETRY'))
);
CREATE INDEX payment_webhooks_ix1 ON acredit.payment_webhooks (next_at,id) WHERE state IN ('RECEIVED','PROCESSING','RETRY');
ALTER TABLE acredit.payment_webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.payment_webhooks FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid NOT NULL,
  attempt_id uuid NOT NULL,
  provider varchar(48) NOT NULL,
  account_ref varchar(100) NOT NULL,
  operation_ref varchar(180) NOT NULL,
  amount_minor bigint NOT NULL,
  currency varchar(3) NOT NULL,
  provider_fee_minor bigint,
  settlement_minor bigint,
  settlement_currency varchar(3),
  effective_at timestamptz NOT NULL,
  applied_at timestamptz,
  state varchar(32) DEFAULT 'UNAPPLIED' NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (order_id,id),
  UNIQUE (provider,account_ref,operation_ref),
  FOREIGN KEY (order_id,attempt_id,provider,account_ref) REFERENCES acredit.payment_attempts (order_id,id,provider,account_ref) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (length(trim(operation_ref))>0 AND amount_minor>0 AND (provider_fee_minor IS NULL OR provider_fee_minor>=0)),
  CHECK ((settlement_minor IS NULL)=(settlement_currency IS NULL)),
  CHECK ((state='APPLIED')=(applied_at IS NOT NULL)),
  CHECK (currency ~ '^[A-Z]{3}$'),
  CHECK (settlement_currency ~ '^[A-Z]{3}$'),
  CHECK (state IN ('UNAPPLIED', 'APPLIED', 'RETURNED'))
);
CREATE UNIQUE INDEX payments_ix1 ON acredit.payments (order_id) WHERE applied_at IS NOT NULL;
CREATE INDEX payments_ix2 ON acredit.payments (order_id,attempt_id);
CREATE INDEX payments_ix3 ON acredit.payments (effective_at,id);
ALTER TABLE acredit.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.payments FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.refund_requests (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid NOT NULL,
  payment_id uuid NOT NULL,
  requested_by uuid NOT NULL,
  request_key uuid NOT NULL,
  amount_minor bigint NOT NULL,
  state varchar(32) DEFAULT 'REQUESTED' NOT NULL,
  decided_by uuid,
  decided_at timestamptz,
  decision_reason varchar(180),
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (requested_by,request_key),
  UNIQUE (id,payment_id),
  UNIQUE (order_id,id),
  FOREIGN KEY (order_id,payment_id) REFERENCES acredit.payments (order_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (requested_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (decided_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (amount_minor>0),
  CHECK ((state IN ('APPROVED','REJECTED'))=(decided_at IS NOT NULL)),
  CHECK ((decided_at IS NULL)=(decided_by IS NULL) AND (decided_at IS NULL)=(decision_reason IS NULL)),
  CHECK (decided_by IS NULL OR (decided_by<>requested_by AND decided_at>=created_at AND length(trim(decision_reason))>0)),
  CHECK (state IN ('REQUESTED', 'APPROVED', 'REJECTED', 'WITHDRAWN'))
);
CREATE INDEX refund_requests_ix1 ON acredit.refund_requests (created_at) WHERE state='REQUESTED';
ALTER TABLE acredit.refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.refund_requests FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.refund_units (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid NOT NULL,
  refund_id uuid NOT NULL,
  unit_id uuid NOT NULL,
  amount_minor bigint NOT NULL,
  cancel_ticket boolean NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (refund_id,unit_id),
  FOREIGN KEY (order_id,refund_id) REFERENCES acredit.refund_requests (order_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (order_id,unit_id) REFERENCES acredit.order_units (order_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (amount_minor>=0)
);
CREATE INDEX refund_units_ix1 ON acredit.refund_units (unit_id);
ALTER TABLE acredit.refund_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.refund_units FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.payment_adjustments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  payment_id uuid NOT NULL,
  refund_id uuid,
  kind varchar(32) NOT NULL,
  amount_minor bigint NOT NULL,
  request_ref uuid DEFAULT gen_random_uuid() NOT NULL,
  external_ref varchar(180),
  state varchar(32) DEFAULT 'PENDING' NOT NULL,
  effective_at timestamptz,
  actor_id uuid,
  reason varchar(160) NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (request_ref),
  UNIQUE (payment_id,external_ref),
  FOREIGN KEY (payment_id) REFERENCES acredit.payments (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (refund_id,payment_id) REFERENCES acredit.refund_requests (id,payment_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (actor_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((refund_id IS NULL OR kind='REFUND')),
  CHECK (amount_minor>0),
  CHECK ((state='POSTED')=(effective_at IS NOT NULL)),
  CHECK (kind IN ('REFUND', 'CHARGEBACK', 'REVERSAL')),
  CHECK (state IN ('PENDING', 'POSTED', 'FAILED', 'UNKNOWN'))
);
CREATE UNIQUE INDEX payment_adjustments_ix1 ON acredit.payment_adjustments (refund_id) WHERE refund_id IS NOT NULL AND state<>'FAILED';
CREATE INDEX payment_adjustments_ix2 ON acredit.payment_adjustments (payment_id,state);
ALTER TABLE acredit.payment_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.payment_adjustments FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.payment_incidents (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  payment_id uuid,
  webhook_id uuid,
  reason varchar(80) NOT NULL,
  state varchar(32) DEFAULT 'OPEN' NOT NULL,
  resolved_by uuid,
  resolved_at timestamptz,
  outcome varchar(240),
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  FOREIGN KEY (payment_id) REFERENCES acredit.payments (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (webhook_id) REFERENCES acredit.payment_webhooks (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (resolved_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (num_nonnulls(payment_id,webhook_id)=1),
  CHECK ((state='RESOLVED')=(resolved_at IS NOT NULL)),
  CHECK ((resolved_at IS NULL)=(resolved_by IS NULL)),
  CHECK ((resolved_at IS NULL)=(outcome IS NULL)),
  CHECK (state IN ('OPEN', 'RESOLVED'))
);
CREATE UNIQUE INDEX payment_incidents_ix1 ON acredit.payment_incidents (payment_id,reason) WHERE payment_id IS NOT NULL;
CREATE UNIQUE INDEX payment_incidents_ix2 ON acredit.payment_incidents (webhook_id,reason) WHERE webhook_id IS NOT NULL;
CREATE INDEX payment_incidents_ix3 ON acredit.payment_incidents (created_at) WHERE state='OPEN';
ALTER TABLE acredit.payment_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.payment_incidents FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.tickets (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  unit_id uuid NOT NULL,
  public_id uuid DEFAULT gen_random_uuid() NOT NULL,
  state varchar(32) DEFAULT 'VALID' NOT NULL,
  used_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason varchar(160),
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (unit_id),
  UNIQUE (public_id),
  UNIQUE (event_id,id),
  FOREIGN KEY (event_id,unit_id) REFERENCES acredit.order_units (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((state='USED')=(used_at IS NOT NULL)),
  CHECK ((state='CANCELLED')=(cancelled_at IS NOT NULL)),
  CHECK ((cancelled_at IS NULL)=(cancellation_reason IS NULL)),
  CHECK (state IN ('VALID', 'BLOCKED', 'USED', 'CANCELLED'))
);
CREATE INDEX tickets_ix1 ON acredit.tickets (event_id,state);
ALTER TABLE acredit.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.tickets FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.ticket_credentials (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id uuid NOT NULL,
  generation integer NOT NULL,
  qr_digest bytea NOT NULL,
  manual_digest bytea NOT NULL,
  material_enc bytea,
  revoked_at timestamptz,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (ticket_id,generation),
  UNIQUE (qr_digest),
  UNIQUE (manual_digest),
  FOREIGN KEY (ticket_id) REFERENCES acredit.tickets (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((revoked_at IS NULL OR revoked_at>=created_at) AND qr_digest<>manual_digest AND generation>0 AND octet_length(qr_digest)=32 AND octet_length(manual_digest)=32),
  CHECK (revoked_at IS NOT NULL OR material_enc IS NOT NULL)
);
CREATE UNIQUE INDEX ticket_credentials_ix1 ON acredit.ticket_credentials (ticket_id) WHERE revoked_at IS NULL;
ALTER TABLE acredit.ticket_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.ticket_credentials FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.checkins (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  ticket_id uuid,
  operator_id uuid NOT NULL,
  method varchar(32) NOT NULL,
  result varchar(32) NOT NULL,
  request_id uuid NOT NULL,
  reversed_at timestamptz,
  reversed_by uuid,
  reason varchar(160),
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (operator_id,request_id),
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,ticket_id) REFERENCES acredit.tickets (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (operator_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (reversed_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((ticket_id IS NULL)=(result IN ('INVALID','WRONG_EVENT','DENIED'))),
  CHECK (reversed_at IS NULL OR reversed_at>=created_at),
  CHECK (reversed_at IS NULL OR result='ADMITTED'),
  CHECK ((reversed_at IS NULL)=(reversed_by IS NULL) AND (reversed_at IS NULL)=(reason IS NULL)),
  CHECK (method IN ('QR', 'MANUAL')),
  CHECK (result IN ('ADMITTED', 'USED', 'CANCELLED', 'BLOCKED', 'INVALID', 'WRONG_EVENT', 'DENIED'))
);
CREATE UNIQUE INDEX checkins_ix1 ON acredit.checkins (ticket_id) WHERE result='ADMITTED' AND reversed_at IS NULL;
CREATE INDEX checkins_ix2 ON acredit.checkins (event_id,created_at,id);
ALTER TABLE acredit.checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.checkins FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid NOT NULL,
  channel varchar(32) NOT NULL,
  purpose varchar(32) NOT NULL,
  generation integer DEFAULT 1 NOT NULL,
  state varchar(32) DEFAULT 'QUEUED' NOT NULL,
  next_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  lease_until timestamptz,
  lease_id uuid,
  attempt_count integer DEFAULT 0 NOT NULL,
  max_attempts integer DEFAULT 6 NOT NULL,
  sent_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (order_id,channel,purpose,generation),
  FOREIGN KEY (order_id) REFERENCES acredit.orders (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((delivered_at IS NULL OR delivered_at>=sent_at) AND generation>0 AND attempt_count>=0 AND max_attempts>0 AND attempt_count<=max_attempts),
  CHECK ((state='DELIVERED')=(delivered_at IS NOT NULL)),
  CHECK (state NOT IN ('SENT','DELIVERED') OR sent_at IS NOT NULL),
  CHECK ((state='SENDING')=(lease_until IS NOT NULL) AND (lease_id IS NULL)=(lease_until IS NULL)),
  CHECK (channel IN ('EMAIL', 'WHATSAPP')),
  CHECK (purpose IN ('PURCHASE', 'REISSUE', 'CANCELLATION', 'REFUND')),
  CHECK (state IN ('QUEUED', 'SENDING', 'SENT', 'DELIVERED', 'RETRY', 'UNKNOWN', 'FAILED'))
);
CREATE INDEX notifications_ix1 ON acredit.notifications (next_at,id) WHERE state IN ('QUEUED','RETRY','SENDING');
ALTER TABLE acredit.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.notifications FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.notification_attempts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  notification_id uuid NOT NULL,
  attempt_no integer NOT NULL,
  provider varchar(48) NOT NULL,
  remote_id varchar(180),
  outcome varchar(32) NOT NULL,
  error_code varchar(64),
  finished_at timestamptz,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (notification_id,attempt_no),
  FOREIGN KEY (notification_id) REFERENCES acredit.notifications (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (attempt_no>0),
  CHECK ((outcome='STARTED')=(finished_at IS NULL)),
  CHECK (outcome IN ('STARTED', 'ACCEPTED', 'REJECTED', 'UNKNOWN'))
);
CREATE INDEX notification_attempts_ix1 ON acredit.notification_attempts (provider,remote_id) WHERE remote_id IS NOT NULL;
ALTER TABLE acredit.notification_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.notification_attempts FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.report_share_links (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  label varchar(120) NOT NULL,
  recipient_enc bytea,
  token_digest bytea NOT NULL,
  capabilities jsonb NOT NULL,
  created_by uuid NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  revoked_by uuid,
  version integer DEFAULT 1 NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (event_id,id),
  UNIQUE (token_digest),
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (revoked_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK ((revoked_at IS NULL OR revoked_at>=created_at) AND octet_length(token_digest)=32 AND version>0 AND expires_at>created_at),
  CHECK (recipient_enc IS NOT NULL OR revoked_at IS NOT NULL),
  CHECK ((revoked_at IS NULL)=(revoked_by IS NULL)),
  CHECK (jsonb_typeof(capabilities)='object')
);
CREATE INDEX report_share_links_ix1 ON acredit.report_share_links (event_id,created_at);
ALTER TABLE acredit.report_share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.report_share_links FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.report_access_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  link_id uuid NOT NULL,
  link_version integer NOT NULL,
  session_digest bytea NOT NULL,
  challenge_digest bytea,
  attempts integer DEFAULT 0 NOT NULL,
  challenge_expires_at timestamptz NOT NULL,
  verified_at timestamptz,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (session_digest),
  FOREIGN KEY (link_id) REFERENCES acredit.report_share_links (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (octet_length(session_digest)=32 AND attempts>=0 AND (challenge_digest IS NULL OR challenge_digest<>session_digest) AND link_version>0),
  CHECK (created_at<challenge_expires_at AND challenge_expires_at<=expires_at),
  CHECK ((verified_at IS NULL AND revoked_at IS NULL AND challenge_digest IS NOT NULL AND octet_length(challenge_digest)=32) OR (challenge_digest IS NULL AND (verified_at IS NOT NULL OR revoked_at IS NOT NULL))),
  CHECK (verified_at IS NULL OR (verified_at>=created_at AND verified_at<challenge_expires_at))
);
CREATE INDEX report_access_sessions_ix1 ON acredit.report_access_sessions (link_id) WHERE revoked_at IS NULL;
CREATE INDEX report_access_sessions_ix2 ON acredit.report_access_sessions (expires_at);
ALTER TABLE acredit.report_access_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.report_access_sessions FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.report_access_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  link_id uuid,
  viewer_id uuid,
  action varchar(32) NOT NULL,
  result varchar(32) NOT NULL,
  request_id uuid NOT NULL,
  scope_digest bytea NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  FOREIGN KEY (event_id) REFERENCES acredit.events (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,link_id) REFERENCES acredit.report_share_links (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (viewer_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (num_nonnulls(link_id,viewer_id)=1 AND octet_length(scope_digest)=32),
  CHECK (action IN ('CHALLENGE', 'VERIFY', 'READ', 'EXPORT')),
  CHECK (result IN ('ALLOWED', 'DENIED', 'LIMITED'))
);
CREATE INDEX report_access_logs_ix1 ON acredit.report_access_logs (event_id,created_at,id);
CREATE INDEX report_access_logs_ix2 ON acredit.report_access_logs (created_at);
ALTER TABLE acredit.report_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.report_access_logs FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.command_receipts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id uuid NOT NULL,
  operation varchar(64) NOT NULL,
  command_key uuid NOT NULL,
  input_digest bytea NOT NULL,
  resource_id uuid NOT NULL,
  result_code varchar(48) NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (actor_id,operation,command_key),
  FOREIGN KEY (actor_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (octet_length(input_digest)=32 AND expires_at>created_at)
);
CREATE INDEX command_receipts_ix1 ON acredit.command_receipts (expires_at);
ALTER TABLE acredit.command_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.command_receipts FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.audit_entries (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid,
  event_id uuid,
  actor_id uuid,
  service varchar(60),
  action varchar(80) NOT NULL,
  resource_type varchar(64) NOT NULL,
  resource_id uuid NOT NULL,
  request_id uuid NOT NULL,
  result varchar(32) NOT NULL,
  reason varchar(180),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  FOREIGN KEY (organization_id) REFERENCES acredit.organizations (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (organization_id,event_id) REFERENCES acredit.events (organization_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (actor_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (num_nonnulls(actor_id,service)=1),
  CHECK (event_id IS NULL OR organization_id IS NOT NULL),
  CHECK (jsonb_typeof(before_data)='object'),
  CHECK (jsonb_typeof(after_data)='object'),
  CHECK (result IN ('OK', 'DENIED', 'ERROR'))
);
CREATE INDEX audit_entries_ix1 ON acredit.audit_entries (event_id,created_at,id);
CREATE INDEX audit_entries_ix2 ON acredit.audit_entries (resource_type,resource_id,created_at);
CREATE INDEX audit_entries_ix3 ON acredit.audit_entries (created_at);
ALTER TABLE acredit.audit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.audit_entries FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.cash_movements (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  currency varchar(3) NOT NULL,
  representative_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  delivered_by uuid NOT NULL,
  kind varchar(32) NOT NULL,
  amount_minor bigint NOT NULL,
  difference_minor bigint NOT NULL,
  reference uuid NOT NULL,
  correction_of uuid,
  received_at timestamptz NOT NULL,
  note varchar(240),
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (reference),
  UNIQUE (event_id,currency,representative_id,id),
  FOREIGN KEY (event_id,currency) REFERENCES acredit.events (id,currency) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (representative_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (receiver_id) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (delivered_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,currency,representative_id,correction_of) REFERENCES acredit.cash_movements (event_id,currency,representative_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (receiver_id<>delivered_by AND receiver_id<>representative_id),
  CHECK ((kind='HANDOVER' AND amount_minor>0 AND correction_of IS NULL) OR (kind='CORRECTION' AND amount_minor<>0 AND correction_of IS NOT NULL AND correction_of<>id AND note IS NOT NULL)),
  CHECK (currency ~ '^[A-Z]{3}$'),
  CHECK (kind IN ('HANDOVER', 'CORRECTION'))
);
CREATE INDEX cash_movements_ix1 ON acredit.cash_movements (event_id,representative_id,received_at);
ALTER TABLE acredit.cash_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.cash_movements FORCE ROW LEVEL SECURITY;

CREATE TABLE acredit.settlement_entries (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL,
  currency varchar(3) NOT NULL,
  terms_revision integer NOT NULL,
  order_id uuid,
  kind varchar(32) NOT NULL,
  amount_minor bigint NOT NULL,
  source_key varchar(160) NOT NULL,
  posted_at timestamptz NOT NULL,
  posted_by uuid NOT NULL,
  reason varchar(180) NOT NULL,
  created_at timestamptz DEFAULT clock_timestamp() NOT NULL,
  UNIQUE (event_id,source_key),
  FOREIGN KEY (event_id,currency) REFERENCES acredit.events (id,currency) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,terms_revision) REFERENCES acredit.commercial_terms (event_id,revision) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (event_id,order_id) REFERENCES acredit.orders (event_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY (posted_by) REFERENCES acredit.profiles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CHECK (amount_minor<>0 AND (kind='ADJUSTMENT' OR amount_minor>0)),
  CHECK ((kind<>'PLATFORM_COMMISSION' OR order_id IS NOT NULL) AND (kind<>'EVENT_FEE' OR order_id IS NULL)),
  CHECK (length(trim(source_key))>0 AND length(trim(reason))>0),
  CHECK (currency ~ '^[A-Z]{3}$'),
  CHECK (kind IN ('PLATFORM_COMMISSION', 'EVENT_FEE', 'WITHHOLDING', 'ADJUSTMENT', 'PAYOUT'))
);
CREATE UNIQUE INDEX settlement_entries_ix1 ON acredit.settlement_entries (event_id) WHERE kind='EVENT_FEE';
CREATE UNIQUE INDEX settlement_entries_ix2 ON acredit.settlement_entries (order_id) WHERE kind='PLATFORM_COMMISSION';
CREATE INDEX settlement_entries_ix3 ON acredit.settlement_entries (event_id,posted_at);
ALTER TABLE acredit.settlement_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE acredit.settlement_entries FORCE ROW LEVEL SECURITY;


CREATE FUNCTION acredit.protect_history() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
BEGIN
  RAISE EXCEPTION 'append only' USING ERRCODE='23514';
END;
$$;
REVOKE ALL ON FUNCTION acredit.protect_history() FROM PUBLIC;
CREATE TRIGGER protect_history BEFORE UPDATE OR DELETE ON acredit.commercial_terms
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE UPDATE OR DELETE ON acredit.settlement_entries
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE UPDATE OR DELETE ON acredit.cash_movements
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE UPDATE OR DELETE ON acredit.refund_units
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();

CREATE TRIGGER protect_history BEFORE DELETE ON acredit.orders
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE DELETE ON acredit.order_units
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE DELETE ON acredit.tickets
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE DELETE ON acredit.payments
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE DELETE ON acredit.payment_attempts
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE DELETE ON acredit.payment_adjustments
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE DELETE ON acredit.refund_requests
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();
CREATE TRIGGER protect_history BEFORE DELETE ON acredit.inventory_blocks
  FOR EACH ROW EXECUTE FUNCTION acredit.protect_history();

CREATE FUNCTION acredit.preserve_order() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
BEGIN
  IF (OLD.id,OLD.event_id,OLD.buyer_id,OLD.reference,OLD.origin,OLD.form_revision,OLD.terms_revision,
      OLD.currency,OLD.subtotal_minor,OLD.discount_minor,OLD.fee_minor,OLD.total_minor,OLD.expires_at,OLD.event_snapshot,OLD.created_at)
     IS DISTINCT FROM
     (NEW.id,NEW.event_id,NEW.buyer_id,NEW.reference,NEW.origin,NEW.form_revision,NEW.terms_revision,
      NEW.currency,NEW.subtotal_minor,NEW.discount_minor,NEW.fee_minor,NEW.total_minor,NEW.expires_at,NEW.event_snapshot,NEW.created_at)
     OR (OLD.state<>NEW.state AND (OLD.state='CANCELLED' OR NEW.state='OPEN'))
     OR (OLD.reservation_state<>'ACTIVE' AND (OLD.reservation_state,OLD.reservation_closed_at)
         IS DISTINCT FROM (NEW.reservation_state,NEW.reservation_closed_at))
     OR (OLD.reservation_state='ACTIVE' AND NEW.reservation_state='CONVERTED' AND clock_timestamp()>=OLD.expires_at)
  THEN RAISE EXCEPTION 'frozen order or expired hold' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION acredit.preserve_order() FROM PUBLIC;
CREATE TRIGGER preserve_order BEFORE UPDATE ON acredit.orders
  FOR EACH ROW EXECUTE FUNCTION acredit.preserve_order();

CREATE FUNCTION acredit.move_inventory() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
DECLARE
  dh integer:=0; da integer:=0; db integer:=0;
  ev events%ROWTYPE;
BEGIN
  SELECT * INTO STRICT ev FROM events WHERE id=NEW.event_id FOR NO KEY UPDATE;
  IF TG_TABLE_NAME='order_units' THEN
    IF TG_OP='INSERT' THEN
      IF NEW.state<>'HELD' OR ev.state<>'PUBLISHED' OR NOT (ev.sales_open<=clock_timestamp() AND clock_timestamp()<ev.sales_close)
      THEN RAISE EXCEPTION 'sale closed' USING ERRCODE='23514'; END IF;
    ELSE
      IF (OLD.id,OLD.order_id,OLD.event_id,OLD.type_id,OLD.stage_id,OLD.client_unit_id,OLD.type_label,OLD.stage_label,
          OLD.subtotal_minor,OLD.discount_minor,OLD.fee_minor,OLD.total_minor)
         IS DISTINCT FROM
         (NEW.id,NEW.order_id,NEW.event_id,NEW.type_id,NEW.stage_id,NEW.client_unit_id,NEW.type_label,NEW.stage_label,
          NEW.subtotal_minor,NEW.discount_minor,NEW.fee_minor,NEW.total_minor)
         OR (OLD.state<>NEW.state AND (OLD.state='RELEASED' OR NEW.state='HELD'))
      THEN RAISE EXCEPTION 'invalid unit change' USING ERRCODE='23514'; END IF;
      dh:=-(OLD.state='HELD')::int;
      da:=-(OLD.state='ALLOCATED')::int;
    END IF;
    IF ev.unique_document AND NEW.state<>'RELEASED' AND NEW.document_tag IS NULL
    THEN RAISE EXCEPTION 'missing document tag' USING ERRCODE='23514'; END IF;
    dh:=dh+(NEW.state='HELD')::int;
    da:=da+(NEW.state='ALLOCATED')::int;
  ELSE
    IF TG_OP='UPDATE' THEN
      IF (OLD.id,OLD.event_id,OLD.type_id,OLD.stage_id,OLD.quantity) IS DISTINCT FROM
         (NEW.id,NEW.event_id,NEW.type_id,NEW.stage_id,NEW.quantity) OR OLD.released_at IS NOT NULL
      THEN RAISE EXCEPTION 'invalid block change' USING ERRCODE='23514'; END IF;
      db:=-OLD.quantity;
    END IF;
    IF NEW.released_at IS NULL THEN db:=db+NEW.quantity; END IF;
  END IF;
  IF (dh,da,db)=(0,0,0) THEN RETURN NULL; END IF;
  UPDATE events SET held=held+dh,allocated=allocated+da,blocked=blocked+db,version=version+1 WHERE id=NEW.event_id;
  IF NEW.type_id IS NOT NULL THEN
    UPDATE ticket_types SET held=held+dh,allocated=allocated+da,blocked=blocked+db
      WHERE id=NEW.type_id AND event_id=NEW.event_id AND (dh<=0 OR enabled);
    IF NOT FOUND THEN RAISE EXCEPTION 'unavailable type' USING ERRCODE='23514'; END IF;
  END IF;
  IF NEW.stage_id IS NOT NULL THEN
    UPDATE price_stages SET held=held+dh,allocated=allocated+da,blocked=blocked+db
      WHERE id=NEW.stage_id AND type_id=NEW.type_id AND event_id=NEW.event_id
        AND (dh<=0 OR (enabled AND starts_at<=clock_timestamp() AND clock_timestamp()<ends_at));
    IF NOT FOUND THEN RAISE EXCEPTION 'unavailable stage' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION acredit.move_inventory() FROM PUBLIC;
CREATE TRIGGER move_inventory AFTER INSERT OR UPDATE ON acredit.order_units
  FOR EACH ROW EXECUTE FUNCTION acredit.move_inventory();
CREATE TRIGGER move_inventory AFTER INSERT OR UPDATE ON acredit.inventory_blocks
  FOR EACH ROW EXECUTE FUNCTION acredit.move_inventory();

CREATE FUNCTION acredit.validate_purchase() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
DECLARE
  oid uuid; o orders%ROWTYPE; paid boolean;
BEGIN
  IF TG_TABLE_NAME='orders' THEN oid:=NEW.id;
  ELSIF TG_TABLE_NAME='tickets' THEN SELECT order_id INTO STRICT oid FROM order_units WHERE id=NEW.unit_id;
  ELSE oid:=NEW.order_id;
  END IF;
  SELECT * INTO STRICT o FROM orders WHERE id=oid FOR NO KEY UPDATE;
  SELECT EXISTS (SELECT FROM payments WHERE order_id=oid AND state='APPLIED') INTO paid;
  IF EXISTS (SELECT FROM payments p JOIN payment_adjustments a ON a.payment_id=p.id
       WHERE p.order_id=oid AND p.state='APPLIED' AND a.kind='REFUND' AND a.refund_id IS NULL AND a.state<>'FAILED')
    OR paid IS DISTINCT FROM (o.reservation_state='CONVERTED' AND o.total_minor>0)
    OR EXISTS (SELECT FROM payments p JOIN payment_attempts a ON a.id=p.attempt_id
      WHERE p.order_id=oid AND p.state='APPLIED' AND
        (p.amount_minor<>o.total_minor OR p.currency<>o.currency OR a.state<>'SUCCEEDED'))
    OR NOT EXISTS (SELECT FROM order_units u LEFT JOIN tickets t ON t.unit_id=u.id WHERE u.order_id=oid
      HAVING sum(u.subtotal_minor)=o.subtotal_minor AND sum(u.discount_minor)=o.discount_minor
        AND sum(u.fee_minor)=o.fee_minor AND sum(u.total_minor)=o.total_minor
        AND bool_and(CASE o.state WHEN 'OPEN' THEN u.state='HELD'
               WHEN 'CANCELLED' THEN u.state='RELEASED' ELSE u.state<>'HELD' END)
        AND (o.state<>'FULFILLED' OR bool_or(u.state='ALLOCATED'))
        AND bool_and((t.id IS NOT NULL)=(o.reservation_state='CONVERTED'))
        AND bool_and(t.id IS NULL OR ((t.state='CANCELLED')=(u.state='RELEASED'))))
    OR (o.reservation_state='CONVERTED' AND 2<>(SELECT count(*) FROM notifications
       WHERE order_id=oid AND purpose='PURCHASE' AND generation=1))
  THEN RAISE EXCEPTION 'inconsistent order, allocation, delivery or payment' USING ERRCODE='23514'; END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION acredit.validate_purchase() FROM PUBLIC;
CREATE CONSTRAINT TRIGGER validate_purchase AFTER INSERT OR UPDATE ON acredit.orders
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION acredit.validate_purchase();
CREATE CONSTRAINT TRIGGER validate_purchase AFTER INSERT OR UPDATE ON acredit.order_units
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION acredit.validate_purchase();
CREATE CONSTRAINT TRIGGER validate_purchase AFTER INSERT OR UPDATE ON acredit.payments
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION acredit.validate_purchase();
CREATE CONSTRAINT TRIGGER validate_purchase AFTER INSERT OR UPDATE ON acredit.tickets
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION acredit.validate_purchase();

CREATE FUNCTION acredit.guard_sales() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
DECLARE
  eid uuid; rep uuid;
BEGIN
  IF TG_TABLE_NAME='tickets' THEN
    IF (OLD.id,OLD.unit_id,OLD.event_id,OLD.public_id) IS DISTINCT FROM (NEW.id,NEW.unit_id,NEW.event_id,NEW.public_id)
      OR (OLD.state='CANCELLED' AND NEW.state<>OLD.state)
    THEN RAISE EXCEPTION 'immutable ticket' USING ERRCODE='23514'; END IF;
    RETURN NEW;
  ELSIF TG_TABLE_NAME='payments' THEN
    IF TG_OP='UPDATE' AND ((OLD.id,OLD.order_id,OLD.attempt_id,OLD.operation_ref,OLD.account_ref,OLD.provider,OLD.currency,OLD.amount_minor,OLD.effective_at)
       IS DISTINCT FROM (NEW.id,NEW.order_id,NEW.attempt_id,NEW.operation_ref,NEW.account_ref,NEW.provider,NEW.currency,NEW.amount_minor,NEW.effective_at)
       OR (OLD.state<>'UNAPPLIED' AND (OLD.state,OLD.applied_at) IS DISTINCT FROM (NEW.state,NEW.applied_at)))
    THEN RAISE EXCEPTION 'immutable charge' USING ERRCODE='23514'; END IF;
    IF NEW.state='RETURNED' AND NEW.amount_minor IS DISTINCT FROM
      (SELECT sum(amount_minor) FROM payment_adjustments WHERE payment_id=NEW.id AND kind='REFUND' AND state='POSTED')
    THEN RAISE EXCEPTION 'full refund required' USING ERRCODE='23514'; END IF;
    IF NEW.state='APPLIED' AND (TG_OP='INSERT' OR OLD.state='UNAPPLIED')
        AND EXISTS (SELECT FROM payment_adjustments WHERE payment_id=NEW.id AND state<>'FAILED')
    THEN RAISE EXCEPTION 'charge already under adjustment' USING ERRCODE='23514'; END IF;
    IF NEW.state<>'APPLIED' OR (TG_OP='UPDATE' AND OLD.state='APPLIED') THEN RETURN NEW; END IF;
    SELECT representative_id INTO rep FROM payment_attempts WHERE id=NEW.attempt_id FOR SHARE;
  ELSE
    IF TG_OP='UPDATE' AND ((OLD.id,OLD.order_id,OLD.rail,OLD.provider,OLD.account_ref,OLD.request_ref,OLD.representative_id)
       IS DISTINCT FROM (NEW.id,NEW.order_id,NEW.rail,NEW.provider,NEW.account_ref,NEW.request_ref,NEW.representative_id)
       OR (OLD.state='SUCCEEDED' AND NEW.state<>OLD.state))
    THEN RAISE EXCEPTION 'immutable attempt' USING ERRCODE='23514'; END IF;
    rep:=NEW.representative_id;
  END IF;
  IF rep IS NOT NULL THEN
    SELECT event_id INTO STRICT eid FROM orders WHERE id=NEW.order_id;
    PERFORM 1 FROM event_access g JOIN profiles p ON p.id=g.profile_id
      WHERE g.event_id=eid AND g.profile_id=rep AND g.role_code='REPRESENTATIVE'
        AND g.revoked_at IS NULL AND (g.expires_at IS NULL OR g.expires_at>clock_timestamp())
        AND p.state='ACTIVE' AND p.auth_id IS NOT NULL FOR SHARE OF g,p;
    IF NOT FOUND THEN RAISE EXCEPTION 'inactive representative' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION acredit.guard_sales() FROM PUBLIC;
CREATE TRIGGER guard_sales BEFORE INSERT OR UPDATE ON acredit.payments
  FOR EACH ROW EXECUTE FUNCTION acredit.guard_sales();
CREATE TRIGGER guard_sales BEFORE INSERT OR UPDATE ON acredit.payment_attempts
  FOR EACH ROW EXECUTE FUNCTION acredit.guard_sales();
CREATE TRIGGER guard_sales BEFORE UPDATE ON acredit.tickets
  FOR EACH ROW EXECUTE FUNCTION acredit.guard_sales();

CREATE FUNCTION acredit.guard_refund() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
DECLARE
  r refund_requests%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME='refund_units' THEN
    SELECT * INTO r FROM refund_requests WHERE id=NEW.refund_id FOR NO KEY UPDATE;
    IF r.state<>'REQUESTED' THEN RAISE EXCEPTION 'closed decision' USING ERRCODE='23514'; END IF;
    RETURN NEW;
  END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.state<>'REQUESTED' OR NOT EXISTS (SELECT FROM orders WHERE id=NEW.order_id AND buyer_id=NEW.requested_by)
    THEN RAISE EXCEPTION 'buyer request required' USING ERRCODE='23514'; END IF;
  ELSE
    IF OLD.state<>'REQUESTED' OR (OLD.id,OLD.order_id,OLD.payment_id,OLD.requested_by,OLD.request_key,OLD.amount_minor,OLD.created_at)
      IS DISTINCT FROM (NEW.id,NEW.order_id,NEW.payment_id,NEW.requested_by,NEW.request_key,NEW.amount_minor,NEW.created_at)
    THEN RAISE EXCEPTION 'immutable request' USING ERRCODE='23514'; END IF;
    IF NEW.state IN ('APPROVED','REJECTED') THEN
      PERFORM 1 FROM global_roles g JOIN profiles p ON p.id=g.profile_id
        WHERE g.profile_id=NEW.decided_by AND g.role_code IN ('ADMIN','SUPER_ADMIN')
          AND g.revoked_at IS NULL AND (g.expires_at IS NULL OR g.expires_at>clock_timestamp())
          AND p.state='ACTIVE' AND p.auth_id IS NOT NULL FOR SHARE OF g,p;
      IF NOT FOUND THEN RAISE EXCEPTION 'supervision required' USING ERRCODE='23514'; END IF;
    END IF;
    IF NEW.state='APPROVED' AND NEW.amount_minor IS DISTINCT FROM
        (SELECT sum(amount_minor) FROM refund_units WHERE refund_id=NEW.id)
    THEN RAISE EXCEPTION 'missing allocation' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION acredit.guard_refund() FROM PUBLIC;
CREATE TRIGGER guard_refund BEFORE INSERT OR UPDATE ON acredit.refund_requests
  FOR EACH ROW EXECUTE FUNCTION acredit.guard_refund();
CREATE TRIGGER guard_refund BEFORE INSERT ON acredit.refund_units
  FOR EACH ROW EXECUTE FUNCTION acredit.guard_refund();

CREATE FUNCTION acredit.limit_adjustments() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
DECLARE
  p payments%ROWTYPE;
  refunds numeric; disputed numeric; reversible numeric;
BEGIN
  IF TG_OP='UPDATE' AND (OLD.state IN ('FAILED','POSTED') OR
     (OLD.id,OLD.payment_id,OLD.refund_id,OLD.amount_minor,OLD.kind,OLD.request_ref)
     IS DISTINCT FROM (NEW.id,NEW.payment_id,NEW.refund_id,NEW.amount_minor,NEW.kind,NEW.request_ref))
  THEN RAISE EXCEPTION 'immutable adjustment' USING ERRCODE='23514'; END IF;

  IF current_setting('transaction_isolation')<>'read committed'
  THEN RAISE EXCEPTION 'adjustments require READ COMMITTED' USING ERRCODE='25000'; END IF;
  -- En READ COMMITTED el agregado posterior al bloqueo ve el commit previo.
  SELECT * INTO STRICT p FROM payments WHERE id=NEW.payment_id FOR NO KEY UPDATE;
  SELECT coalesce(sum(amount_minor) FILTER (WHERE kind='REFUND'),0),
    coalesce(sum(CASE WHEN kind='CHARGEBACK' THEN amount_minor
                      WHEN kind='REVERSAL' AND state='POSTED' THEN -amount_minor ELSE 0 END),0)
    ,coalesce(sum(CASE WHEN kind='CHARGEBACK' AND state='POSTED' THEN amount_minor
                       WHEN kind='REVERSAL' THEN -amount_minor ELSE 0 END),0)
    INTO refunds,disputed,reversible FROM payment_adjustments WHERE payment_id=p.id AND state<>'FAILED';
  IF reversible<0 OR disputed<0 OR refunds+disputed>p.amount_minor
  THEN RAISE EXCEPTION 'insufficient refundable balance' USING ERRCODE='23514'; END IF;
  IF NEW.kind='REFUND' AND p.state='UNAPPLIED' AND NEW.state<>'FAILED'
      AND NOT EXISTS (SELECT FROM global_roles g JOIN profiles x ON x.id=g.profile_id
       WHERE g.profile_id=NEW.actor_id AND g.role_code IN ('ADMIN','SUPER_ADMIN') AND x.state='ACTIVE'
         AND x.auth_id IS NOT NULL AND g.revoked_at IS NULL AND (g.expires_at IS NULL OR g.expires_at>clock_timestamp()))
  THEN RAISE EXCEPTION 'review required' USING ERRCODE='23514'; END IF;
  IF NEW.kind='REFUND' AND p.state='APPLIED' THEN
    IF NOT EXISTS (SELECT FROM refund_requests WHERE id=NEW.refund_id AND state='APPROVED' AND amount_minor=NEW.amount_minor)
      OR EXISTS (SELECT FROM payment_adjustments a JOIN refund_units f ON f.refund_id=a.refund_id
        JOIN order_units u ON u.id=f.unit_id WHERE a.payment_id=p.id AND a.state<>'FAILED'
        GROUP BY u.id,u.total_minor HAVING sum(f.amount_minor)>u.total_minor OR count(*) FILTER (WHERE f.cancel_ticket)>1)
    THEN RAISE EXCEPTION 'approval or unit balance missing' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION acredit.limit_adjustments() FROM PUBLIC;
CREATE TRIGGER limit_adjustments AFTER INSERT OR UPDATE ON acredit.payment_adjustments
  FOR EACH ROW EXECUTE FUNCTION acredit.limit_adjustments();

CREATE FUNCTION acredit.verify_operator() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
DECLARE
  actor uuid;
BEGIN
  IF TG_TABLE_NAME='checkins' THEN
    IF NEW.result='ADMITTED' THEN
      PERFORM 1 FROM event_access g JOIN profiles p ON g.profile_id=p.id
       WHERE g.event_id=NEW.event_id AND g.profile_id=NEW.operator_id AND g.role_code='ACCREDITATION_STAFF'
        AND g.revoked_at IS NULL AND (g.expires_at IS NULL OR g.expires_at>clock_timestamp())
        AND p.state='ACTIVE' AND p.auth_id IS NOT NULL FOR SHARE OF g,p;
      IF NOT FOUND THEN RAISE EXCEPTION 'inactive operator' USING ERRCODE='23514'; END IF;
    END IF;
    RETURN NEW;
  ELSIF TG_TABLE_NAME='cash_movements' THEN
    actor:=NEW.receiver_id;
    IF NOT EXISTS (SELECT FROM event_access WHERE event_id=NEW.event_id
        AND profile_id=NEW.representative_id AND role_code='REPRESENTATIVE')
    THEN RAISE EXCEPTION 'no representative history' USING ERRCODE='23514'; END IF;
  ELSE
    actor:=NEW.posted_by;
    IF NEW.order_id IS NOT NULL AND NOT EXISTS (SELECT FROM orders WHERE id=NEW.order_id
        AND terms_revision=NEW.terms_revision AND reservation_state='CONVERTED')
    THEN RAISE EXCEPTION 'unmatched terms' USING ERRCODE='23514'; END IF;
  END IF;
  PERFORM 1 FROM global_roles g JOIN profiles p ON p.id=g.profile_id
    WHERE g.profile_id=actor AND g.role_code IN ('ADMIN','SUPER_ADMIN')
      AND g.revoked_at IS NULL AND (g.expires_at IS NULL OR g.expires_at>clock_timestamp())
      AND p.state='ACTIVE' AND p.auth_id IS NOT NULL FOR SHARE OF g,p;
  IF NOT FOUND THEN RAISE EXCEPTION 'finance role required' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION acredit.verify_operator() FROM PUBLIC;
CREATE TRIGGER verify_operator BEFORE INSERT ON acredit.checkins
  FOR EACH ROW EXECUTE FUNCTION acredit.verify_operator();
CREATE TRIGGER verify_operator BEFORE INSERT ON acredit.cash_movements
  FOR EACH ROW EXECUTE FUNCTION acredit.verify_operator();
CREATE TRIGGER verify_operator BEFORE INSERT ON acredit.settlement_entries
  FOR EACH ROW EXECUTE FUNCTION acredit.verify_operator();

CREATE FUNCTION acredit.validate_admission() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, acredit, pg_temp AS $$
DECLARE
  tid uuid; status text;
BEGIN
  IF TG_TABLE_NAME='tickets' THEN tid:=NEW.id; ELSE tid:=NEW.ticket_id; END IF;
  IF tid IS NULL THEN RETURN NULL; END IF;
  SELECT state INTO STRICT status FROM tickets WHERE id=tid FOR NO KEY UPDATE;
  IF (status='USED') IS DISTINCT FROM EXISTS (SELECT FROM checkins WHERE ticket_id=tid AND result='ADMITTED' AND reversed_at IS NULL)
    OR (status='CANCELLED' AND EXISTS (SELECT FROM ticket_credentials WHERE ticket_id=tid AND revoked_at IS NULL))
  THEN RAISE EXCEPTION 'admission or credential mismatch' USING ERRCODE='23514'; END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION acredit.validate_admission() FROM PUBLIC;
CREATE CONSTRAINT TRIGGER validate_admission AFTER INSERT OR UPDATE ON acredit.tickets
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION acredit.validate_admission();
CREATE CONSTRAINT TRIGGER validate_admission AFTER INSERT OR UPDATE ON acredit.checkins
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION acredit.validate_admission();

COMMIT;
