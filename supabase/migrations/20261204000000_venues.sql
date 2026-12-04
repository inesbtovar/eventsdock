-- Fase 1: espaços (venues) e equipa
-- Correr no Supabase: SQL Editor → colar e executar (ou `supabase db push`).

-- ── Tabelas ────────────────────────────────────────────────────────────────
create table if not exists venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  email text,
  phone text,
  website text,
  address text,
  city text,
  capacity_max integer,
  description text,
  logo_url text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists venue_members (
  venue_id uuid not null references venues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  email text,
  created_at timestamptz not null default now(),
  primary key (venue_id, user_id)
);
create index if not exists venue_members_user_idx on venue_members(user_id);

create table if not exists venue_invites (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references venues(id) on delete cascade,
  email text not null,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create index if not exists venue_invites_venue_idx on venue_invites(venue_id);

alter table events add column if not exists venue_id uuid references venues(id) on delete cascade;
create index if not exists events_venue_idx on events(venue_id);

-- ── Funções auxiliares (security definer evita recursão nas políticas) ─────
create or replace function is_venue_member(v uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from venue_members where venue_id = v and user_id = auth.uid());
$$;

create or replace function is_venue_owner(v uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from venue_members where venue_id = v and user_id = auth.uid() and role = 'owner');
$$;

-- Cria o espaço + o utilizador como dono, e associa os eventos antigos dele.
create or replace function create_venue(p_name text, p_slug text, p_city text default null, p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_email text := auth.jwt() ->> 'email';
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if exists (select 1 from venue_members where user_id = auth.uid()) then
    raise exception 'user already belongs to a venue';
  end if;

  insert into venues (name, slug, city, phone, email, created_by)
  values (trim(p_name), p_slug, nullif(trim(p_city), ''), nullif(trim(p_phone), ''), v_email, auth.uid())
  returning id into v_id;

  insert into venue_members (venue_id, user_id, role, email) values (v_id, auth.uid(), 'owner', v_email);

  update events set venue_id = v_id where user_id = auth.uid() and venue_id is null;
  return v_id;
end $$;

-- Aceita um convite: o email da sessão tem de coincidir com o do convite.
create or replace function accept_venue_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  inv venue_invites%rowtype;
  v_email text := lower(auth.jwt() ->> 'email');
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into inv from venue_invites where token = p_token and accepted_at is null;
  if not found then raise exception 'invite not found'; end if;
  if lower(inv.email) <> v_email then raise exception 'invite email mismatch'; end if;
  if exists (select 1 from venue_members where user_id = auth.uid() and venue_id <> inv.venue_id) then
    raise exception 'user already belongs to a venue';
  end if;

  insert into venue_members (venue_id, user_id, role, email)
  values (inv.venue_id, auth.uid(), inv.role, v_email)
  on conflict (venue_id, user_id) do nothing;

  update venue_invites set accepted_at = now() where id = inv.id;
  return inv.venue_id;
end $$;

-- Mostra o nome do espaço na página do convite, sem login.
create or replace function get_invite_preview(p_token text)
returns table (venue_name text, email text, accepted boolean)
language sql stable security definer set search_path = public as $$
  select v.name, i.email, i.accepted_at is not null
  from venue_invites i join venues v on v.id = i.venue_id
  where i.token = p_token;
$$;

revoke all on function create_venue(text, text, text, text) from public, anon;
revoke all on function accept_venue_invite(text) from public, anon;
grant execute on function create_venue(text, text, text, text) to authenticated;
grant execute on function accept_venue_invite(text) to authenticated;
grant execute on function get_invite_preview(text) to anon, authenticated;

-- ── RLS ────────────────────────────────────────────────────────────────────
alter table venues enable row level security;
alter table venue_members enable row level security;
alter table venue_invites enable row level security;

drop policy if exists "members_read_venue" on venues;
create policy "members_read_venue" on venues for select using (is_venue_member(id));
drop policy if exists "owners_update_venue" on venues;
create policy "owners_update_venue" on venues for update using (is_venue_owner(id)) with check (is_venue_owner(id));
-- inserção só pela função create_venue

drop policy if exists "members_read_members" on venue_members;
create policy "members_read_members" on venue_members for select using (is_venue_member(venue_id));
drop policy if exists "owners_delete_members" on venue_members;
create policy "owners_delete_members" on venue_members for delete
  using (is_venue_owner(venue_id) and user_id <> auth.uid());

drop policy if exists "owners_manage_invites" on venue_invites;
create policy "owners_manage_invites" on venue_invites for all
  using (is_venue_owner(venue_id)) with check (is_venue_owner(venue_id));

-- Toda a equipa do espaço trabalha nos eventos e convidados do espaço.
drop policy if exists "venue_members_all_events" on events;
create policy "venue_members_all_events" on events for all
  using (venue_id is not null and is_venue_member(venue_id))
  with check (venue_id is not null and is_venue_member(venue_id));

drop policy if exists "venue_members_all_guests" on guests;
create policy "venue_members_all_guests" on guests for all
  using (event_id in (select id from events where venue_id is not null and is_venue_member(venue_id)))
  with check (event_id in (select id from events where venue_id is not null and is_venue_member(venue_id)));

-- ── Segurança: fechar leitura/escrita pública de convidados ────────────────
-- O README antigo criava políticas "using (true)" que deixam qualquer pessoa com a
-- chave anon (que é pública, está no browser) ler nomes, emails e telefones de TODOS
-- os convidados. A app já não precisa delas: o RSVP público usa o service role.
drop policy if exists "public_rsvp_guests" on guests;
drop policy if exists "public_update_rsvp" on guests;
drop policy if exists "public_rsvp_read" on guests;
drop policy if exists "public_rsvp_update" on guests;
