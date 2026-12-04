-- Fase 5: portal dos noivos — link privado (sem conta) por evento.
-- Fica numa tabela à parte porque "events" tem leitura pública para eventos publicados.
begin;

create table if not exists event_couples (
  event_id uuid primary key references events(id) on delete cascade,
  token text unique,
  couple_name text,
  couple_email text,
  updated_at timestamptz not null default now()
);

alter table event_couples enable row level security;

drop policy if exists "venue_members_all_event_couples" on event_couples;
create policy "venue_members_all_event_couples" on event_couples for all
  using (event_id in (select id from events where venue_id is not null and is_venue_member(venue_id)))
  with check (event_id in (select id from events where venue_id is not null and is_venue_member(venue_id)));

commit;
