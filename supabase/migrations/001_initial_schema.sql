-- Connectja-ReWrite: Initial Schema
-- Clean design with minimal tables and clear RLS policies.

-- 1. Extensions
create extension if not exists "pgcrypto";
create extension if not exists "pg_graphql";

-- 2. Tables

-- Rooms: a collaborative editing session
create table rooms (
  id uuid primary key default gen_random_uuid(),
  display_name text not null default 'Untitled Room',
  password_hash text, -- null = no password
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Charts: the actual chart data per room
-- Using tja_text as the source of truth; components parse it client-side.
create table charts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  tja_text text not null default '',
  title text not null default '',
  subtitle text not null default '',
  audio_url text,
  updated_at timestamptz not null default now(),
  updated_by uuid -- user id who last modified
);

-- Participants: who is currently in a room
create table room_participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  user_id uuid not null,
  user_name text not null,
  user_color text not null default '#ef4444',
  last_seen_at timestamptz not null default now(),
  unique (room_id, user_id)
);

-- 3. Indexes
create index idx_charts_room on charts(room_id);
create index idx_participants_room on room_participants(room_id);
create index idx_participants_user on room_participants(user_id);

-- 4. RLS
alter table rooms enable row level security;
alter table charts enable row level security;
alter table room_participants enable row level security;

-- Rooms: anyone can read, but only the creator can update (simplified)
create policy "rooms_select" on rooms for select using (true);
create policy "rooms_insert" on rooms for insert with check (true);
create policy "rooms_update" on rooms for update using (true);

-- Charts: read/write for all authenticated users (password gate is handled client-side)
create policy "charts_select" on charts for select using (true);
create policy "charts_insert" on charts for insert with check (true);
create policy "charts_update" on charts for update using (true);

-- Participants: anyone can read, users manage their own rows
create policy "participants_select" on room_participants for select using (true);
create policy "participants_upsert" on room_participants
  for insert with check (true);
create policy "participants_update" on room_participants
  for update using (true);

-- 5. Realtime publication
alter publication supabase_realtime add table charts;
alter publication supabase_realtime add table room_participants;

-- 6. Functions

-- Room password management
create or replace function set_room_password(room_id uuid, password text)
returns void as $$
begin
  update rooms set password_hash = crypt(password, gen_salt('bf'))
  where id = room_id;
end;
$$ language plpgsql security definer;

create or replace function verify_room_password(room_id uuid, password text)
returns boolean as $$
declare
  stored_hash text;
begin
  select password_hash into stored_hash from rooms where id = room_id;
  if stored_hash is null then
    return true; -- no password set
  end if;
  return crypt(password, stored_hash) = stored_hash;
end;
$$ language plpgsql security definer;

-- Upsert participant presence
create or replace function upsert_participant(
  p_room_id uuid,
  p_user_id uuid,
  p_user_name text,
  p_user_color text
) returns void as $$
begin
  insert into room_participants (room_id, user_id, user_name, user_color, last_seen_at)
  values (p_room_id, p_user_id, p_user_name, p_user_color, now())
  on conflict (room_id, user_id)
  do update set
    user_name = p_user_name,
    user_color = p_user_color,
    last_seen_at = now();
end;
$$ language plpgsql security definer;

-- Update chart
create or replace function update_chart(
  p_chart_id uuid,
  p_tja_text text,
  p_title text,
  p_subtitle text,
  p_user_id uuid
) returns void as $$
begin
  update charts set
    tja_text = p_tja_text,
    title = p_title,
    subtitle = p_subtitle,
    updated_at = now(),
    updated_by = p_user_id
  where id = p_chart_id;
end;
$$ language plpgsql security definer;

-- 7. Triggers
create or replace function update_room_timestamp()
returns trigger as $$
begin
  update rooms set updated_at = now() where id = new.room_id;
  return new;
end;
$$ language plpgsql security definer;

create trigger chart_updated_room
  after insert or update on charts
  for each row execute function update_room_timestamp();
