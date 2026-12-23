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

