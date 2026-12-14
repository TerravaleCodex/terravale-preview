DO $t$ declare actor uuid; cid uuid; campaign uuid; chosen text; f uuid; r jsonb; denied boolean; begin
select a."userId",c.id,c.campaign_id into actor,cid,campaign from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.campaigns ca on ca.id=c.campaign_id and ca.owner_id=i.user_id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing'; end if;
select id into chosen from public.terravale_proficiency_catalog where kind='language' and enabled limit 1;
begin
execute 'grant execute on function public.terravale_divine_canon_rest(uuid,text),public.terravale_dm_set_character_training(uuid,text,text,text,text[]),public.terravale_dm_save_custom_feat(uuid,uuid,jsonb,boolean),public.terravale_dm_assign_custom_feat(uuid,uuid,boolean,text) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_divine_canon_rest(cid,'long');
if r->>'rest' is distinct from 'long' then raise exception 'rest failed'; end if;
r:=public.terravale_dm_set_character_training(cid,'language',chosen,'grant',array[]::text[]);
if (r->>'updated')::boolean is distinct from true then raise exception 'training failed'; end if;
r:=public.terravale_dm_save_custom_feat(campaign,null,jsonb_build_object('name','Migration regression '||gen_random_uuid()::text,'state','ready'),false);
f:=(r->>'id')::uuid;
r:=public.terravale_dm_assign_custom_feat(f,cid,true,'Migration regression');
if (r->>'granted')::boolean is distinct from true then raise exception 'grant failed'; end if;
perform public.terravale_dm_assign_custom_feat(f,cid,false,'Migration regression');
perform public.terravale_dm_save_custom_feat(campaign,f,'{}',true);
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_dm_save_custom_feat(campaign,null,'{}',false); exception when insufficient_privilege or invalid_authorization_specification then denied:=true; end;
if not denied then raise exception 'unlinked write accepted'; end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null; end;
execute 'reset role'; end $t$;
grant execute on function public.terravale_divine_canon_rest(uuid,text),public.terravale_dm_set_character_training(uuid,text,text,text,text[]),public.terravale_dm_save_custom_feat(uuid,uuid,jsonb,boolean),public.terravale_dm_assign_custom_feat(uuid,uuid,boolean,text) to authenticated;
