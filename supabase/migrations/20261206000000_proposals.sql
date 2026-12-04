-- Fase 3: pacotes do espaço e propostas aos clientes
begin;

-- Dados para pagamento do sinal (mostrados na proposta aceite)
alter table venues add column if not exists payment_instructions text;
alter table venues add column if not exists deposit_percent integer not null default 30
  check (deposit_percent between 0 and 100);

-- Pacotes: menu/serviço com preço por pessoa ou preço fixo
create table if not exists venue_packages (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references venues(id) on delete cascade,
  name text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  pricing text not null default 'per_person' check (pricing in ('per_person', 'fixed')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists venue_packages_venue_idx on venue_packages(venue_id);

-- Proposta enviada a um cliente (a partir de um pedido)
create table if not exists proposals (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references venues(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  title text not null,
  client_name text not null,
  client_email text,
  event_date date,
  guest_count integer check (guest_count is null or guest_count between 1 and 5000),
  -- linhas: [{ "name": text, "description": text, "unit_cents": int, "qty": int }]
  items jsonb not null default '[]'::jsonb,
  discount_cents integer not null default 0 check (discount_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  deposit_cents integer not null default 0 check (deposit_cents >= 0),
  notes text,
  valid_until date,
  status text not null default 'rascunho'
    check (status in ('rascunho', 'enviada', 'aceite', 'recusada', 'expirada')),
  sent_at timestamptz,
  viewed_at timestamptz,
  accepted_at timestamptz,
  accepted_name text,
  deposit_paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists proposals_venue_idx on proposals(venue_id);
create index if not exists proposals_lead_idx on proposals(lead_id);

drop trigger if exists proposals_touch on proposals;
create trigger proposals_touch before update on proposals for each row execute function touch_updated_at();

alter table venue_packages enable row level security;
alter table proposals enable row level security;

drop policy if exists "venue_members_all_packages" on venue_packages;
create policy "venue_members_all_packages" on venue_packages for all
  using (is_venue_member(venue_id)) with check (is_venue_member(venue_id));

-- Página pública da proposta usa o service role (por token), não RLS.
drop policy if exists "venue_members_all_proposals" on proposals;
create policy "venue_members_all_proposals" on proposals for all
  using (is_venue_member(venue_id)) with check (is_venue_member(venue_id));

commit;
