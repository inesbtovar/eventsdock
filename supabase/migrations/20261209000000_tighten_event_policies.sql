-- Eventos de espaços: acesso só pela equipa do espaço (is_venue_member).
-- As políticas antigas por user_id (app B2C) ficam limitadas a eventos sem espaço, porque:
--  * permitiam criar/mover um evento para o venue_id de outro espaço;
--  * quem saísse da equipa mantinha acesso aos eventos (e convidados) que criou.
-- As páginas públicas leem com a chave de serviço, por isso a leitura pública de eventos publicados
-- deixa de ser necessária (expunha user_id/venue_id e outras colunas a qualquer visitante).

drop policy if exists "events: select published" on public.events;
drop policy if exists "public_read_events" on public.events;
drop policy if exists "events: select own" on public.events;
drop policy if exists "events: insert own" on public.events;
drop policy if exists "events: update own" on public.events;
drop policy if exists "owner_all_events" on public.events;

create policy "legacy_owner_events" on public.events
  for all
  using (venue_id is null and auth.uid() = user_id)
  with check (venue_id is null and auth.uid() = user_id);

drop policy if exists "owner_all_guests" on public.guests;
drop policy if exists "guests: owner full access" on public.guests;

create policy "legacy_owner_guests" on public.guests
  for all
  using (exists (select 1 from public.events e where e.id = guests.event_id and e.venue_id is null and e.user_id = auth.uid()))
  with check (exists (select 1 from public.events e where e.id = guests.event_id and e.venue_id is null and e.user_id = auth.uid()));

drop policy if exists "events: delete own" on public.events;
