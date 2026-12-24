-- Ejecutar en un proyecto Supabase propio (no en el de otra aplicación).
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_key text not null unique,          -- nombre normalizado para deduplicar
  address text,
  comuna text,
  region text,
  resolucion_sanitaria text,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  barcode text not null unique,           -- GTIN-14
  name text,
  brand text,
  image_url text,
  country_of_origin text,
  manufacturer_id uuid references companies(id),
  importer_id uuid references companies(id),
  distributor_id uuid references companies(id),
  source text not null default 'ocr' check (source in ('ocr','openfoodfacts','code')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table scan_logs (
  id uuid primary key,                    -- id de sesión de escaneo (cliente)
  product_id uuid references products(id) on delete set null,
  barcode text,
  raw_code text,
  lot text,
  harvest_date date,
  production_date date,
  packaging_date date,
  expiry_date date,
  origin_address text,                    -- el origen puede variar entre lotes
  origin_comuna text,
  origin_region text,
  resolucion_sanitaria text,
  source_url text,
  extra_info text[],
  ocr jsonb,
  created_at timestamptz not null default now()
);
create index on scan_logs (product_id, created_at desc);

-- Sin políticas: solo el backend (service role) puede leer y escribir.
alter table companies enable row level security;
alter table products enable row level security;
alter table scan_logs enable row level security;
