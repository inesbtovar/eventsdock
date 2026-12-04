-- Fase 2: pedidos de orçamento (leads) e calendário
-- Correr depois de 20261204000000_venues.sql

alter table venues add column if not exists max_events_per_day integer not null default 1
  check (max_events_per_day between 1 and 20);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references venues(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  event_type text not null default 'casamento'
    check (event_type in ('casamento', 'batizado', 'aniversario', 'empresa', 'outro')),
  event_date date,
  guest_count integer check (guest_count is null or guest_count between 1 and 5000),
  message text,
  status text not null default 'novo'
    check (status in ('novo', 'contactado', 'visita', 'proposta', 'reservado', 'perdido')),
  source text not null default 'formulario' check (source in ('formulario', 'manual')),
  notes text,
  visit_at timestamptz,
  lost_reason text,
  event_id uuid references events(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_venue_status_idx on leads(venue_id, status);
create index if not exists leads_venue_date_idx on leads(venue_id, event_date);

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists leads_touch on leads;
create trigger leads_touch before update on leads for each row execute function touch_updated_at();

alter table leads enable row level security;

-- A equipa do espaço gere os pedidos. Pedidos públicos entram pela API (service role).
drop policy if exists "venue_members_all_leads" on leads;
create policy "venue_members_all_leads" on leads for all
  using (is_venue_member(venue_id)) with check (is_venue_member(venue_id));
