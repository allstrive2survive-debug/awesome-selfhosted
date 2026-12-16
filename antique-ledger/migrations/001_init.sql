create table if not exists owner_profiles (
  owner_sub text primary key,
  legal_name text not null default '',
  preferred_name text not null default '',
  phone text not null default '',
  email text not null default '',
  address_line1 text not null default '',
  address_line2 text not null default '',
  city text not null default '',
  region text not null default '',
  postal_code text not null default '',
  country text not null default '',
  id_type text not null default '',
  id_number text not null default '',
  id_issuer text not null default '',
  id_expires text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists pieces (
  id text primary key,
  owner_sub text not null,
  title text not null,
  category text not null default '',
  era text not null default '',
  maker text not null default '',
  materials text not null default '',
  condition text not null default '',
  provenance text not null default '',
  estimated_value_cents bigint,
  acquired_on text not null default '',
  location text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pieces_owner_idx on pieces (owner_sub);
