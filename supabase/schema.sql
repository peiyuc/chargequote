create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text not null,
  zip_code text not null,
  city text,
  state text,
  timeline text,
  ownership text,
  parking_type text,
  panel_location text,
  has_charger text,
  preferred_contact text,
  notes text,
  estimate text,
  calculator jsonb not null default '{}'::jsonb,
  source_path text
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_zip_code_idx on public.leads (zip_code);
create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_state_idx on public.leads (state);
