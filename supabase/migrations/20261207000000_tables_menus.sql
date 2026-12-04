-- Fase 4: plano de mesas, opções de menu e escolha de cada convidado
begin;

-- Opções de prato principal do evento, ex.: ["Carne", "Peixe", "Vegetariano", "Criança"]
alter table events add column if not exists menu_options jsonb not null default '[]'::jsonb;

create table if not exists event_tables (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  seats integer not null default 10 check (seats between 1 and 100),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists event_tables_event_idx on event_tables(event_id);

alter table guests add column if not exists table_id uuid references event_tables(id) on delete set null;
alter table guests add column if not exists menu_choice text;
alter table guests add column if not exists plus_one_menu_choice text;
create index if not exists guests_table_idx on guests(table_id);

alter table event_tables enable row level security;

drop policy if exists "venue_members_all_event_tables" on event_tables;
create policy "venue_members_all_event_tables" on event_tables for all
  using (event_id in (select id from events where venue_id is not null and is_venue_member(venue_id)))
  with check (event_id in (select id from events where venue_id is not null and is_venue_member(venue_id)));

commit;
