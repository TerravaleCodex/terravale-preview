CREATE OR REPLACE FUNCTION public.terravale_divine_dm_source_add(target_campaign uuid, target_set uuid, source_path text, source_kind text, source_markdown text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=(select auth.uid()); digest_hex text; existing_hash text;
begin
 if actor is null or not exists(
  select 1 from auth.identities where user_id=actor and provider='discord'
 ) then raise exception 'Verified Discord required' using errcode='28000';end if;
 if not authz.is_dm(target_campaign) then
  raise exception 'Campaign DM only' using errcode='42501';end if;
 if target_set is null or source_path is null or
  length(source_path) not between 1 and 500 or
  source_path like '/%' or position(E'\\' in source_path)>0 or
  source_path ~ '(^|/)\\.\\.?(/|$)' or
  source_kind not in('system','collection','single','unclassified') or
  source_markdown is null or octet_length(source_markdown) not between 1 and 250000
 then raise exception 'Invalid source document' using errcode='22023';end if;
 digest_hex:=encode(sha256(convert_to(source_markdown,'UTF8')),'hex');
 select content_sha256 into existing_hash
 from public.terravale_divine_archive_sources
 where campaign_id=target_campaign and source_set=target_set and
  terravale_divine_archive_sources.source_path=terravale_divine_dm_source_add.source_path;
 if existing_hash is not null then
  if existing_hash<>digest_hex then
   raise exception 'Source path already exists with different content; use a new archive ID' using errcode='23505';
  end if;
  return jsonb_build_object('stored',true,'unchanged',true,'sha256',digest_hex);
 end if;
 if (select coalesce(sum(octet_length(s.source_markdown)),0)
     from public.terravale_divine_archive_sources s
     where s.campaign_id=target_campaign and s.source_set=target_set)
      + octet_length(source_markdown) > 8000000
 then raise exception 'Archive source set exceeds 8 MB' using errcode='22023';end if;
 insert into public.terravale_divine_archive_sources(
  campaign_id,source_set,source_path,source_kind,source_markdown,content_sha256,uploaded_by
 ) values(target_campaign,target_set,source_path,source_kind,source_markdown,digest_hex,actor)
 on conflict on constraint tv275_source_path_unique do nothing;
 select content_sha256 into existing_hash
 from public.terravale_divine_archive_sources s
 where s.campaign_id=target_campaign and s.source_set=target_set and s.source_path=terravale_divine_dm_source_add.source_path;
 if existing_hash is distinct from digest_hex then
  raise exception 'Concurrent source conflict; use a fresh archive ID' using errcode='23505';end if;
 return jsonb_build_object('stored',true,'sha256',digest_hex);
end $function$
;
DO $t$ declare actor uuid; campaign uuid; source_set uuid:=gen_random_uuid(); r jsonb; h text; path text:='Migration/Major Gods/Test.md'; body text:='Migration test source mechanics'; denied boolean; begin
select a."userId",ca.id into actor,campaign from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.campaigns ca on ca.owner_id=i.user_id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin
execute 'grant execute on function public.terravale_divine_dm_source_add(uuid,uuid,text,text,text),public.terravale_divine_dm_index_source_entries(uuid,uuid,jsonb) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_divine_dm_source_add(campaign,source_set,path,'single',body);h:=r->>'sha256';
r:=public.terravale_divine_dm_source_add(campaign,source_set,path,'single',body);
if (r->>'unchanged')::boolean is distinct from true then raise exception 'idempotency failed';end if;
r:=public.terravale_divine_dm_index_source_entries(campaign,source_set,jsonb_build_array(jsonb_build_object('source_path',path,'source_hash',h,'source_ordinal',1,'kind','divine','title','Migration test','heading','Migration test','mechanics',body,'patron','Ixi','tier',1,'required_favour',1,'slot','major')));
if (r->>'inserted')::int is distinct from 1 then raise exception 'index failed';end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false;begin perform public.terravale_divine_dm_source_add(campaign,source_set,path,'single',body);exception when insufficient_privilege or invalid_authorization_specification then denied:=true;end;
if not denied then raise exception 'unauthorized import';end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null;end;
execute 'reset role';end $t$;
grant execute on function public.terravale_divine_dm_source_add(uuid,uuid,text,text,text),public.terravale_divine_dm_index_source_entries(uuid,uuid,jsonb) to authenticated;
