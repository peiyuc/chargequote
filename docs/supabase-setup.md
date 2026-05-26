# Supabase Setup

## 1. Create the database table

Open Supabase, select the project, then go to SQL Editor and run:

```sql
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text not null,
  zip_code text not null,
  timeline text,
  notes text,
  estimate text,
  calculator jsonb not null default '{}'::jsonb,
  source_path text
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_zip_code_idx on public.leads (zip_code);
create index if not exists leads_email_idx on public.leads (email);
```

The same SQL is also stored in `supabase/schema.sql`.

## 2. Copy Supabase credentials

In Supabase, open Project Settings, then API.

Copy:

```text
Project URL
service_role key
```

Use `service_role`, not `anon`, because the API route writes leads from the server.

## 3. Add Vercel environment variables

From the project directory:

```bash
npx vercel env add SUPABASE_URL production
npx vercel env add SUPABASE_SERVICE_ROLE_KEY production
npx vercel deploy --prod --yes
```

## 4. Check configuration

Open:

```text
https://chargequote.com/api/leads
```

Expected:

```json
{
  "ok": true,
  "supabaseConfigured": true,
  "emailConfigured": false
}
```

Email can be configured later with Resend.
