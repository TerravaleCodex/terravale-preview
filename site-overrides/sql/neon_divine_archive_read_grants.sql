DO $t$ declare actor uuid; cid uuid; campaign uuid; entry uuid; source uuid; r jsonb; denied boolean; begin
select a."userId",c.id,c.campaign_id into actor,cid,campaign from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.campaigns ca on ca.id=c.campaign_id and ca.owner_id=i.user_id where a."providerId"='discord' and exists(select 1 from public.terravale_divine_archive_entries e where e.campaign_id=c.campaign_id) and exists(select 1 from public.terravale_divine_archive_sources s where s.campaign_id=c.campaign_id) limit 1;
if actor is null then raise exception 'archive fixture missing'; end if;
select id into entry from public.terravale_divine_archive_entries where campaign_id=campaign limit 1;
select id into source from public.terravale_divine_archive_sources where campaign_id=campaign limit 1;
begin
execute 'grant execute on function public.terravale_divine_dm_archive_list(uuid,uuid,text,text,integer,integer),public.terravale_divine_dm_archive_read(uuid,uuid),public.terravale_divine_dm_archive_search_v282(uuid,uuid,text,text,integer,text,text,text,text,text,integer,integer),public.terravale_divine_dm_archive_search_v285(uuid,uuid,text,text,integer,text,text,text,text,text,integer,integer,text),public.terravale_divine_dm_source_manifest(uuid),public.terravale_divine_dm_source_read(uuid,uuid) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_divine_dm_archive_list(campaign); if (r->>'total')::int<1 then raise exception 'empty archive';end if;
r:=public.terravale_divine_dm_archive_read(campaign,entry); if r->>'id' is distinct from entry::text then raise exception 'wrong entry';end if;
perform public.terravale_divine_dm_archive_search_v282(campaign,cid);
perform public.terravale_divine_dm_archive_search_v285(campaign,cid);
r:=public.terravale_divine_dm_source_manifest(campaign); if jsonb_array_length(r)<1 then raise exception 'empty manifest';end if;
r:=public.terravale_divine_dm_source_read(campaign,source); if r->>'id' is distinct from source::text then raise exception 'wrong source';end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_divine_dm_source_read(campaign,source); exception when insufficient_privilege or invalid_authorization_specification then denied:=true;end;
if not denied then raise exception 'unlinked source read accepted';end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null;end;
execute 'reset role';end $t$;
grant execute on function public.terravale_divine_dm_archive_list(uuid,uuid,text,text,integer,integer),public.terravale_divine_dm_archive_read(uuid,uuid),public.terravale_divine_dm_archive_search_v282(uuid,uuid,text,text,integer,text,text,text,text,text,integer,integer),public.terravale_divine_dm_archive_search_v285(uuid,uuid,text,text,integer,text,text,text,text,text,integer,integer,text),public.terravale_divine_dm_source_manifest(uuid),public.terravale_divine_dm_source_read(uuid,uuid) to authenticated;
