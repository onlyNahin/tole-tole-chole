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
