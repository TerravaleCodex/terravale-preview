-- One-time approved ID remap; preserve account UUIDs and Discord identity.
begin;
lock table public.terravale_profiles in access exclusive mode;
do $guard$ begin if (select count(*) from public.terravale_profiles)<>4 or (select count(*) from public.terravale_profiles where (tvuid,discord_username) in (('TV-001','haruki.kuro'),('TV-002','shady5tray'),('TV-096','k1ngdeadman'),('TV-112','zekken24')))<>4 then raise exception 'Unexpected profile mapping';end if;end $guard$;
update public.terravale_profiles set tvuid=case tvuid when 'TV-001' then 'TV-000' when 'TV-096' then 'TV-003' when 'TV-112' then 'TV-004' else tvuid end where tvuid in ('TV-001','TV-096','TV-112');
alter table public.terravale_profiles add constraint tvuid_001_reserved check(tvuid <> 'TV-001');
alter sequence public.terravale_tvuid_counter minvalue 2 start with 5 restart with 5;
alter table public.terravale_profiles alter column tvuid set default ('TV-' || to_char(nextval('public.terravale_tvuid_counter'), 'FM9999999999999999000'));
CREATE OR REPLACE FUNCTION public.terravale_sync_discord_profile()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  caller uuid := (select auth.uid());
  identity_record record;
  saved public.terravale_profiles;
begin
  if caller is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select i.provider_id as discord_uid,
    regexp_replace(coalesce(nullif(i.identity_data->>'name',''),
                            nullif(i.identity_data->>'full_name',''),'Discord user'),
                   '#0$', '') as discord_username,
    nullif(coalesce(i.identity_data->>'avatar_url',i.identity_data->>'picture',''),'') as discord_avatar_url
  into identity_record from auth.identities i
  where i.user_id=caller and i.provider='discord'
  order by i.updated_at desc nulls last limit 1;
  if not found then raise exception 'Verified Discord sign-in required' using errcode='28000'; end if;
  perform pg_advisory_xact_lock(194712, 1);
  update public.terravale_profiles set discord_uid=identity_record.discord_uid, discord_username=identity_record.discord_username, discord_avatar_url=identity_record.discord_avatar_url, updated_at=now() where user_id=caller returning * into saved;
  if not found then
    insert into public.terravale_profiles(user_id,discord_uid,discord_username,discord_avatar_url)
    values(caller,identity_record.discord_uid,identity_record.discord_username,identity_record.discord_avatar_url) returning * into saved;
  end if;
  return jsonb_build_object(
    'user_id',saved.user_id,'tvuid',saved.tvuid,
    'discord_uid',saved.discord_uid,'discord_username',saved.discord_username,
    'discord_avatar_url',saved.discord_avatar_url,
    'custom_avatar_path',saved.custom_avatar_path,'is_dm',authz.is_site_dm());
end $function$;
commit;
