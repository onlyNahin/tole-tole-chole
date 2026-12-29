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
