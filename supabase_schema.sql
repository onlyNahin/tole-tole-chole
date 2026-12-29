begin;
-- Tole Tole Chole - Supabase Schema Definition

-- Enable PostGIS for location features
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Profiles Table (Extends Supabase Auth users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT,
  age INTEGER,
  bio TEXT,
  education TEXT,
  secondary_mobile TEXT,
  gender TEXT,
  religion TEXT,
  social_link TEXT,
  location TEXT,
  interests TEXT[],
  is_premium BOOLEAN DEFAULT FALSE,
  is_verified BOOLEAN DEFAULT FALSE,
  joined_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  coordinates GEOGRAPHY(POINT) -- Requires PostGIS if using for distance
);

-- 2. Connections (Matches)
CREATE TABLE IF NOT EXISTS connections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_1 UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_2 UUID REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'blocked'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_1, user_2)
);

-- 3. Messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  connection_id UUID REFERENCES connections(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id),
  content TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Events
CREATE TABLE IF NOT EXISTS events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT,
  description TEXT,
  date DATE,
  time TIME,
  location TEXT,
  image_url TEXT,
  attendees_count INTEGER DEFAULT 0,
  category TEXT,
  status TEXT DEFAULT 'upcoming',
  price TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Support Tickets
CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY, -- e.g. #T-4092
  user_id UUID REFERENCES profiles(id),
  name TEXT,
  email TEXT,
  issue TEXT,
  status TEXT DEFAULT 'Open',
  priority TEXT DEFAULT 'Medium',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Reports Table
CREATE TABLE IF NOT EXISTS reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_name TEXT,
  user_image TEXT,
  reason TEXT,
  date TEXT DEFAULT CURRENT_DATE::TEXT,
  severity TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'Pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Site Config Table
CREATE TABLE IF NOT EXISTS site_config (
  id TEXT PRIMARY KEY DEFAULT 'default',
  app_name TEXT DEFAULT 'Tole Tole Chole',
  primary_color TEXT DEFAULT '#E63946',
  secondary_color TEXT DEFAULT '#F4A261',
  branding_icon TEXT,
  favicon TEXT,
  hero_title TEXT,
  hero_subtitle TEXT,
  hero_image TEXT,
  feature_title TEXT,
  reviews_title TEXT,
  show_user_count BOOLEAN DEFAULT true,
  user_count_text TEXT,
  reviews JSONB DEFAULT '[]'::jsonb,
  terms_and_conditions TEXT,
  premium_plans JSONB DEFAULT '[]'::jsonb,
  premium_features JSONB DEFAULT '[]'::jsonb,
  premium_permissions JSONB DEFAULT '{}'::jsonb,
  payment_gateway_url TEXT,
  footer_text TEXT,
  social_links JSONB DEFAULT '{}'::jsonb,
  developer_page_url TEXT,
  interests JSONB DEFAULT '[]'::jsonb,
  about_page JSONB DEFAULT '{}'::jsonb,
  maintenance_mode BOOLEAN DEFAULT false,
  allow_new_registrations BOOLEAN DEFAULT true,
  global_announcement TEXT,
  free_daily_swipes INTEGER DEFAULT 20,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Moderation Queue Table
CREATE TABLE IF NOT EXISTS moderation_queue (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_name TEXT,
  image_url TEXT,
  type TEXT DEFAULT 'Profile Photo',
  status TEXT DEFAULT 'Pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. System Logs Table
CREATE TABLE IF NOT EXISTS system_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT,
  admin_name TEXT,
  details TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Moderators Table
CREATE TABLE IF NOT EXISTS moderators (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE,
  role TEXT DEFAULT 'Moderator',
  status TEXT DEFAULT 'Active',
  image TEXT,
  permissions TEXT[],
  last_active TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT,
  title TEXT,
  message TEXT,
  image TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderators ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Public profiles" ON profiles;


DROP POLICY IF EXISTS "Users update own profile" ON profiles;
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Connections access" ON connections;
CREATE POLICY "Connections access" ON connections FOR SELECT USING (auth.uid() = user_1 OR auth.uid() = user_2);

DROP POLICY IF EXISTS "Messages access" ON messages;
CREATE POLICY "Messages access" ON messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM connections WHERE id = messages.connection_id AND (user_1 = auth.uid() OR user_2 = auth.uid()))
);

DROP POLICY IF EXISTS "Public events" ON events;
CREATE POLICY "Public events" ON events FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage events" ON events;


DROP POLICY IF EXISTS "Public site config" ON site_config;
CREATE POLICY "Public site config" ON site_config FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins update config" ON site_config;


DROP POLICY IF EXISTS "Users can submit support" ON support_tickets;
CREATE POLICY "Users can submit support" ON support_tickets FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins manage support" ON support_tickets;


DROP POLICY IF EXISTS "Users can submit reports" ON reports;
CREATE POLICY "Users can submit reports" ON reports FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins manage reports" ON reports;


DROP POLICY IF EXISTS "Admins manage moderation" ON moderation_queue;


DROP POLICY IF EXISTS "Admins manage logs" ON system_logs;


DROP POLICY IF EXISTS "Admins manage moderators" ON moderators;


-- Insert default site config
INSERT INTO site_config (id, app_name, primary_color, secondary_color)
VALUES ('default', 'Tole Tole Chole', '#E63946', '#F4A261')
ON CONFLICT (id) DO NOTHING;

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

-- Record acceptance dates independently of subsequent unmatching.
create table public.daily_matches (
  day date primary key,
  matches bigint not null default 0
);
alter table public.daily_matches enable row level security;
revoke all on public.daily_matches from public, anon, authenticated;

create function public.record_match_day() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'accepted' and (tg_op = 'INSERT' or old.status is distinct from 'accepted') then
    insert into public.daily_matches as d(day, matches)
    values ((statement_timestamp() at time zone 'Asia/Dhaka')::date, 1)
    on conflict(day) do update set matches = d.matches + 1;
  end if;
  return new;
end $$;
revoke execute on function public.record_match_day() from public, anon, authenticated;
create trigger record_match_day after insert or update of status on public.connections
for each row execute function public.record_match_day();

create function public.staff_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (statement_timestamp() at time zone 'Asia/Dhaka')::date;
begin
  if public.is_staff() is not true then
    raise exception 'Staff access required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'events', (select count(*) from public.events where date >= today and lower(status) in ('upcoming','active','ongoing')),
    'reports', (select count(*) from public.reports where status is distinct from 'Resolved'),
    'tickets', (select count(*) from public.support_tickets where status = 'Open'),
    'activity', (select jsonb_agg(jsonb_build_object('name',to_char(day,'Dy'), 'matches',coalesce(matches,0)) order by day)
      from (select today - i as day from generate_series(0,6) i) days
      left join public.daily_matches using(day)),
    'demographics', (select coalesce(jsonb_agg(g order by g.name),'[]'::jsonb) from (
      select case lower(trim(gender)) when 'male' then 'Male' when 'female' then 'Female'
        when 'other' then 'Other' else 'Unspecified' end as name, count(*) as value
      from public.profiles where status='active' group by 1
    ) g)
  );
end $$;
revoke execute on function public.staff_overview() from public, anon;
grant execute on function public.staff_overview() to authenticated;


create table public.premium_transactions (
  reference text primary key check (reference ~ '^[A-Z0-9_-]{4,64}$'),
  paid_on date not null,
  amount_bdt numeric(12,2) not null check (amount_bdt > 0 and amount_bdt < 10000000000),
  kind text not null check (kind in ('payment','refund')),
  recorded_by uuid default auth.uid(),
  recorded_at timestamptz not null default now()
);
alter table public.premium_transactions enable row level security;
revoke all on public.premium_transactions from public, anon, authenticated;
grant insert(reference,paid_on,amount_bdt,kind) on public.premium_transactions to authenticated;
create policy record_receipt on public.premium_transactions for insert to authenticated
with check (public.is_admin() and paid_on <= (now() at time zone 'Asia/Dhaka')::date);

create table public.member_visits (
  member uuid references public.profiles(id) on delete cascade,
  visit uuid not null,
  started timestamptz not null default now(),
  seen timestamptz not null default now(),
  seconds integer not null default 0,
  primary key(member,visit)
);
alter table public.member_visits enable row level security;
revoke all on public.member_visits from public, anon, authenticated;
create index member_visits_started on public.member_visits(started);
create function public.track_visit(visit_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select from public.profiles where id=auth.uid() and status='active') then return; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,1));
  if exists(select from public.member_visits where member=auth.uid() and seen > now()-interval '10 seconds') then return; end if;
  insert into public.member_visits as v(member,visit) values(auth.uid(),visit_id)
  on conflict(member,visit) do update set seen=now(),
    seconds=v.seconds + case when now()-v.seen <= interval '45 seconds'
      then greatest(0,round(extract(epoch from now()-v.seen))::integer) else 0 end;
end $$;
revoke execute on function public.track_visit(uuid) from public,anon;
grant execute on function public.track_visit(uuid) to authenticated;

create function public.admin_analytics() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Dhaka')::date;
  first_month date := date_trunc('month',today::timestamp)::date - interval '5 months';
  since timestamptz := (today-29)::timestamp at time zone 'Asia/Dhaka';
begin
  if public.is_admin() is not true then raise exception 'Admin required' using errcode='42501'; end if;
  return public.staff_overview() || jsonb_build_object(
    'today',today,
    'revenue',(
      select jsonb_agg(jsonb_build_object('name',to_char(m,'Mon YY'),'net',net,'receipts',receipts) order by m)
      from (
        select m, count(t.reference) receipts,
          coalesce(sum(case when kind='refund' then -amount_bdt else amount_bdt end),0) net
        from generate_series(first_month::timestamp,today::timestamp, interval '1 month') m
        left join public.premium_transactions t on t.paid_on>=m and t.paid_on<m+interval '1 month'
        group by m
      ) monthly),
    'visitors',(select count(distinct member) from public.member_visits where started>=since),
    'duration',(select round(avg(seconds)) from public.member_visits where started>=since and seen < now()-interval '1 minute'),
    'retention',(
      with weeks as (
        select member, bool_or(started>=since) returned
        from public.member_visits where started>=since-interval '30 days'
        group by member having bool_or(started<since)
      ) select round(100*avg(returned::int),1) from weeks),
    'messages',(select count(*) from public.messages where created_at>=since),
    'perSender',(select round(count(*)::numeric/nullif(count(distinct sender_id),0),2) from public.messages where created_at>=since),
    'matchRate',(select round(100*avg((status='accepted')::int),1) from public.connections where created_at>=since),
    'matches',(select coalesce(sum(matches),0) from public.daily_matches where day>=today-29)
  );
end $$;
revoke execute on function public.admin_analytics() from public,anon;
grant execute on function public.admin_analytics() to authenticated;

alter table public.profiles
 add column gallery text[] not null default '{}',
 add column discovery_visible boolean not null default true,
 add column show_activity boolean not null default true,
 add column max_distance integer not null default 15 check(max_distance between 1 and 100),
 add column min_age integer not null default 18 check(min_age between 18 and 100),
 add column max_age integer not null default 60 check(max_age between 18 and 100),
 add column language text not null default 'bn' check(language in ('bn','en')),
 add column notify_browser boolean not null default false,
 add column notify_email boolean not null default false,
 add column notify_promo boolean not null default false,
 add column approximate_lat numeric(5,2) check(approximate_lat between -90 and 90),
 add column approximate_lng numeric(5,2) check(approximate_lng between -180 and 180),
 add constraint profiles_age_range check(min_age <= max_age),
 add constraint profiles_location_pair check((approximate_lat is null)=(approximate_lng is null)),
 add constraint profiles_gallery_size check(cardinality(gallery)<=4);

create function public.validate_profile_media() returns trigger
language plpgsql set search_path = '' as $$
declare photo text;
begin
 if new.full_name is not null and length(trim(new.full_name))>100 then raise exception 'Name is too long'; end if;
 if new.age is not null and new.age>100 then raise exception 'Age must be between 18 and 100'; end if;
 if length(coalesce(new.bio,''))>1000 or length(coalesce(new.education,''))>200 then raise exception 'Profile text is too long'; end if;
 if cardinality(new.interests)>5 then raise exception 'Choose at most five interests'; end if;
 foreach photo in array new.gallery loop
  if photo is null or length(photo)>350000 or photo !~ '^data:image/(jpeg|png|webp);base64,' then
    raise exception 'Invalid gallery image';
  end if;
 end loop;
 if new.notify_email then raise exception 'Email notifications are not configured yet'; end if;
 return new;
end $$;
create trigger validate_profile_media before insert or update of full_name,age,bio,education,interests,gallery,notify_email on public.profiles
for each row execute function public.validate_profile_media();

create or replace view public.public_profiles as
 select p.id,p.username,p.full_name,p.avatar_url,p.age,p.bio,p.education,p.gender,p.interests,p.is_verified,
 case when p.share_city then 'Rajshahi' end as shared_city,
 p.gallery,
 case when p.show_activity then p.last_active end as last_active,
 case when p.share_city then p.approximate_lat end as approximate_lat,
 case when p.share_city then p.approximate_lng end as approximate_lng,
 p.discovery_visible
 from public.profiles p
 where public.visible_member(p.id) and (
 p.discovery_visible or p.id=auth.uid() or exists (
  select from public.connections c where c.status='accepted'
  and ((c.user_1=auth.uid() and c.user_2=p.id) or (c.user_2=auth.uid() and c.user_1=p.id))
 ));
revoke all on public.public_profiles from public,anon,authenticated;
grant select on public.public_profiles to authenticated;

create function public.discover_members() returns setof jsonb
language sql stable security invoker set search_path = '' as $$
 with viewer as (select * from public.profiles where id=auth.uid()),
 candidates as (
 select p.*, case when v.approximate_lat is not null and p.approximate_lat is not null then
  6371*2*asin(sqrt(least(1.0,
   power(sin(radians((p.approximate_lat-v.approximate_lat)::double precision)/2),2)+
   cos(radians(v.approximate_lat::double precision))*cos(radians(p.approximate_lat::double precision))*
   power(sin(radians((p.approximate_lng-v.approximate_lng)::double precision)/2),2)
  ))) end distance_km, v.max_distance, v.approximate_lat as viewer_lat
 from public.public_profiles p cross join viewer v
 where p.id<>auth.uid() and p.discovery_visible and p.age between v.min_age and v.max_age
 )
 select to_jsonb(c)-'max_distance'-'viewer_lat'
 from candidates c
 where viewer_lat is null or distance_km<=max_distance
 order by distance_km nulls last,id;
$$;
revoke execute on function public.discover_members() from public,anon;
grant execute on function public.discover_members() to authenticated;

-- Existing conversations stay accessible when discovery visibility is switched off.
drop policy "request connection" on public.connections;
create policy "request connection" on public.connections for insert to authenticated
with check(user_1=auth.uid() and user_2<>auth.uid() and status='pending'
 and public.visible_member(user_2)
 and exists(select from public.public_profiles where id=user_2 and discovery_visible));

create table public.member_alerts (
 id uuid primary key default gen_random_uuid(),
 recipient uuid not null references public.profiles on delete cascade,
 actor uuid not null references public.profiles on delete cascade,
 kind text not null check(kind in ('request','match','message')),
 created_at timestamptz not null default now()
);
alter table public.member_alerts enable row level security;
revoke all on public.member_alerts from public,anon,authenticated;
grant select on public.member_alerts to authenticated;
create index member_alerts_recipient_time on public.member_alerts(recipient,created_at);
create policy own_member_alerts on public.member_alerts for select to authenticated
using(recipient=auth.uid() and public.visible_member(actor));

create function public.create_member_alert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare peer uuid;
begin
 if tg_table_name='messages' then
   select case when c.user_1=new.sender_id then c.user_2 else c.user_1 end into peer
   from public.connections c where c.id=new.connection_id and c.status='accepted';
   if peer is not null then
    insert into public.member_alerts(recipient,actor,kind) values(peer,new.sender_id,'message');
   end if;
 elsif tg_op='INSERT' and new.status='pending' then
   insert into public.member_alerts(recipient,actor,kind) values(new.user_2,new.user_1,'request');
 elsif tg_op='UPDATE' and new.status='accepted' and old.status is distinct from 'accepted' then
   insert into public.member_alerts(recipient,actor,kind) values(new.user_1,new.user_2,'match');
 end if;
 return new;
end $$;
revoke execute on function public.create_member_alert() from public,anon,authenticated;
create trigger alert_connection after insert or update of status on public.connections
for each row execute function public.create_member_alert();
create trigger alert_message after insert on public.messages for each row execute function public.create_member_alert();

create or replace function public.track_visit(visit_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if not exists(select from public.profiles where id=auth.uid() and status='active') then return; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,1));
 if exists(select from public.member_visits where member=auth.uid() and seen>now()-interval '10 seconds') then return; end if;
 update public.profiles set last_active=now() where id=auth.uid();
 insert into public.member_visits as v(member,visit) values(auth.uid(),visit_id)
 on conflict(member,visit) do update set seen=now(),
 seconds=v.seconds+case when now()-v.seen<=interval '45 seconds' then greatest(0,round(extract(epoch from now()-v.seen))::integer) else 0 end;
end $$;


alter table public.member_alerts drop constraint member_alerts_kind_check;
alter table public.member_alerts add constraint member_alerts_kind_check check(kind in ('request','match','message','promo'));
create function public.announce_feature() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if auth.uid() is null or not public.is_admin() then return new; end if;
 if new.global_announcement is distinct from old.global_announcement and length(trim(coalesce(new.global_announcement,'')))>0 then
  insert into public.member_alerts(recipient,actor,kind)
  select id,auth.uid(),'promo' from public.profiles where status='active' and notify_promo;
 end if;
 return new;
end $$;
revoke execute on function public.announce_feature() from public,anon,authenticated;
create trigger announce_feature after update of global_announcement on public.site_config
for each row execute function public.announce_feature();

create function public.validate_avatar_size() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.avatar_url like 'data:%' and
   (length(new.avatar_url)>350000 or new.avatar_url !~ '^data:image/(jpeg|png|webp);base64,') then
  raise exception 'Invalid profile photo';
 end if;
 return new;
end $$;
create trigger validate_avatar_size before insert or update of avatar_url on public.profiles
for each row execute function public.validate_avatar_size();


commit;
