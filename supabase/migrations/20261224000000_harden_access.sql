begin;
-- Compatibility with the project's original hosted schema.
alter table public.profiles
  add column if not exists first_name text, add column if not exists last_name text,
  add column if not exists education text, add column if not exists gender text,
  add column if not exists secondary_mobile text, add column if not exists religion text,
  add column if not exists social_link text;
alter table public.reports add column if not exists user_name text,
  add column if not exists user_image text, add column if not exists date text default current_date::text;
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can see messages in their connections" on public.messages;
drop policy if exists "Users can see their own connections" on public.connections;
-- Staff roles (edit only from the SQL editor)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('admin','moderator'))
);
alter table public.admin_users enable row level security;
create policy "read own role" on public.admin_users for select using (user_id = auth.uid());

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admin_users where user_id = auth.uid() and role = 'admin') $$;

-- Replace the open policies
drop policy if exists "Admins manage events" on events;
drop policy if exists "Admins update config" on site_config;
drop policy if exists "Admins manage support" on support_tickets;
drop policy if exists "Admins manage reports" on reports;
drop policy if exists "Admins manage moderation" on moderation_queue;
drop policy if exists "Admins manage logs" on system_logs;
drop policy if exists "Admins manage moderators" on moderators;

create policy "staff events" on events for all using (is_staff()) with check (is_staff());
create policy "admin config" on site_config for update using (is_admin()) with check (is_admin());
create policy "staff support" on support_tickets for all using (is_staff()) with check (is_staff());
create policy "staff reports" on reports for all using (is_staff()) with check (is_staff());
create policy "staff moderation" on moderation_queue for all using (is_staff()) with check (is_staff());
create policy "admin logs" on system_logs for all using (is_admin()) with check (is_admin());
create policy "admin moderators" on moderators for all using (is_admin()) with check (is_admin());
create policy "staff notifications" on notifications for all using (is_staff()) with check (is_staff());

-- Private profiles with a safe public view
alter table profiles add column if not exists status text not null default 'active'
  check (status in ('active','banned','pending'));
alter table profiles add column if not exists mobile text;
alter table profiles add constraint profiles_adult check (age is null or age >= 18) not valid;

drop policy if exists "Public profiles" on profiles;
create policy "read own or staff" on profiles for select using (id = auth.uid() or is_staff());
create policy "staff update profiles" on profiles for update using (is_staff()) with check (is_staff());
create policy "admin delete profiles" on profiles for delete using (is_admin());

create table public.user_blocks (
  blocker uuid references public.profiles on delete cascade,
  blocked uuid references public.profiles on delete cascade,
  primary key(blocker, blocked), check(blocker <> blocked)
);
alter table public.user_blocks enable row level security;
create policy "manage own blocks" on public.user_blocks for all to authenticated
using (blocker = auth.uid()) with check (blocker = auth.uid());
create function public.visible_member(peer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select from public.profiles where id = auth.uid() and status = 'active')
    and exists(select from public.profiles where id = peer and status = 'active')
    and not exists(select from public.user_blocks where
      (blocker = auth.uid() and blocked = peer) or (blocked = auth.uid() and blocker = peer))
$$;
alter table public.profiles add column share_city boolean not null default false;
create or replace view public.public_profiles as
  select id, username, full_name, avatar_url, age, bio, education, gender, interests, is_verified
   , case when share_city then 'Rajshahi' end as shared_city
  from public.profiles where public.visible_member(id);
revoke all on public.public_profiles from public, anon, authenticated;
grant select on public.public_profiles to authenticated;

-- Protect premium, verified and status
create or replace function public.protect_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.is_premium is distinct from old.is_premium
       or new.is_verified is distinct from old.is_verified
       or new.joined_date is distinct from old.joined_date
       or (new.status is distinct from old.status and not public.is_staff()) then
      raise exception 'not allowed to change protected profile fields';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_profile on profiles;
create trigger protect_profile before update on profiles
  for each row execute function public.protect_profile();

-- Create a profile at sign-up, and backfill existing users
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uname text := nullif(lower(trim(new.raw_user_meta_data->>'username')), '');
begin
  -- Serialize claims to the same username during concurrent registrations.
  if uname is not null then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uname, 0));
    if exists (select from public.profiles where username = uname) then uname := null; end if;
  end if;
  insert into public.profiles (id, full_name, username, mobile)
  values (new.id, new.raw_user_meta_data->>'full_name', uname, new.raw_user_meta_data->>'mobile')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, mobile)
select id, raw_user_meta_data->>'full_name', raw_user_meta_data->>'mobile' from auth.users
on conflict (id) do nothing;

create or replace function public.username_available(name text) returns boolean
language sql stable security definer set search_path = '' as
$$ select not exists (select 1 from public.profiles where username = lower(trim(name))) $$;

-- Only a recipient can accept. Column grants keep both participants immutable.
revoke update on public.connections from public, anon, authenticated;
grant update(status) on public.connections to authenticated;
create unique index connections_pair on public.connections
  (least(user_1,user_2), greatest(user_1,user_2));
drop policy "Connections access" on public.connections;
create policy "read connections" on public.connections for select to authenticated using
  ((user_1 = auth.uid() and public.visible_member(user_2)) or
   (user_2 = auth.uid() and public.visible_member(user_1)));
create policy "request connection" on public.connections for insert to authenticated
  with check(user_1 = auth.uid() and user_2 <> auth.uid() and status = 'pending' and public.visible_member(user_2));
create policy "accept request" on public.connections for update to authenticated
  using(user_2 = auth.uid() and status = 'pending' and public.visible_member(user_1))
  with check(user_2 = auth.uid() and status = 'accepted');
create policy "remove connection" on public.connections for delete to authenticated
  using(auth.uid() in (user_1,user_2));
create policy "send message" on public.messages for insert to authenticated
  with check(sender_id = auth.uid() and length(trim(content)) between 1 and 4000
    and exists(select from public.connections c where c.id = connection_id and c.status = 'accepted'));

create function public.delete_account_as_admin(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Administrator required'; end if;
  update public.support_tickets set user_id = null where user_id = target;
  delete from public.messages where sender_id = target;
  delete from auth.users where id = target;
end $$;
revoke all on function public.delete_account_as_admin(uuid) from public, anon;
grant execute on function public.delete_account_as_admin(uuid) to authenticated;
revoke truncate, references, trigger on public.profiles, public.connections, public.messages, public.events, public.support_tickets, public.reports, public.site_config, public.moderation_queue, public.system_logs, public.moderators, public.notifications, public.admin_users, public.user_blocks from anon, authenticated;


alter table public.support_tickets add column if not exists username text, add column if not exists suggestion text;

-- Atomic fixed-window quotas. Unauthenticated submissions share a public quota.
create table public.submission_limits (
  bucket text primary key, period timestamptz not null, submissions integer not null
);
revoke all on public.submission_limits from public, anon, authenticated;
alter table public.submission_limits enable row level security;
create function public.limit_submissions() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  window_start timestamptz := date_trunc('minute',statement_timestamp());
  maximum integer := case when auth.uid() is null then 30 else 5 end;
begin
  insert into public.submission_limits as l values
    (tg_table_name || '/' || coalesce(auth.uid()::text,'public'), window_start, 1)
  on conflict(bucket) do update set period = excluded.period,
    submissions = case when l.period = excluded.period then l.submissions + 1 else 1 end
    where l.period < excluded.period or l.submissions < maximum;
  if not found then raise exception 'Submission limit reached. Try again in a minute.'; end if;
  return new;
end $$;
create trigger limit_reports before insert on public.reports for each row execute function public.limit_submissions();
create trigger limit_support before insert on public.support_tickets for each row execute function public.limit_submissions();

grant select on public.admin_users to authenticated;
grant select, insert, delete on public.user_blocks to authenticated;
commit;
