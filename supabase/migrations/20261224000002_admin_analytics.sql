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
