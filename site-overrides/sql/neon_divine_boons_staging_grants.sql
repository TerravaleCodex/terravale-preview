DO $t$ declare actor uuid; cid uuid; campaign uuid; p uuid; b uuid; g uuid; r jsonb; denied boolean; k text; begin
select a."userId",c.id,c.campaign_id into actor,cid,campaign from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.campaigns ca on ca.id=c.campaign_id and ca.owner_id=i.user_id where a."providerId"='discord' and (select count(*) from public.terravale_character_divine_boons x join public.terravale_dm_divine_boons z on z.id=x.boon_id where x.character_id=c.id and x.status='active' and z.kind<>'concordant')<3 limit 1;
if actor is null then raise exception 'fixture missing'; end if;
begin
execute 'grant execute on function public.terravale_divine_dm_save_patron(uuid,jsonb,uuid),public.terravale_divine_dm_save_boon(uuid,jsonb,uuid,boolean),public.terravale_divine_dm_grant_boon(uuid,uuid,boolean,text),public.terravale_divine_dm_set_favour(uuid,uuid,integer,text),public.terravale_divine_dm_set_favour_v282(uuid,uuid,integer,text,boolean),public.terravale_divine_dm_relationship_config(uuid,boolean,text,text,boolean,smallint,smallint),public.terravale_divine_use_boon(uuid),public.terravale_divine_refill_boon(uuid) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
k:='migration-'||gen_random_uuid()::text;
r:=public.terravale_divine_dm_save_patron(campaign,jsonb_build_object('key',k,'name','Migration test patron','rank','major'),null);p:=(r->>'id')::uuid;
perform public.terravale_divine_dm_set_favour(cid,p,1,'Migration test');
perform public.terravale_divine_dm_relationship_config(campaign,true,null,null,null,null,null);
r:=public.terravale_divine_dm_set_favour_v282(cid,p,2,'Migration test',true);
if (r->>'score')::integer is distinct from 2 then raise exception 'favour failed';end if;
r:=public.terravale_divine_dm_save_boon(campaign,jsonb_build_object('kind','divine','name','Migration test boon','patron_id',p,'required_favour',1,'state','ready','max_charges',3,'recovery','long'),null,false); b:=(r->>'id')::uuid;
r:=public.terravale_divine_dm_grant_boon(cid,b,true,'Migration test');g:=(r->>'id')::uuid;
r:=public.terravale_divine_use_boon(g);if (r->>'remaining')::integer is distinct from 2 then raise exception 'use failed';end if;
r:=public.terravale_divine_refill_boon(g);if (r->>'remaining')::integer is distinct from 3 then raise exception 'refill failed';end if;
perform public.terravale_divine_dm_grant_boon(cid,b,false,'Migration test');
perform public.terravale_divine_dm_save_boon(campaign,'{}',b,true);
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_divine_dm_set_favour(cid,p,5,'Denied'); exception when insufficient_privilege or invalid_authorization_specification then denied:=true; end;
if not denied then raise exception 'unlinked write accepted'; end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null; end;
execute 'reset role'; end $t$;
grant execute on function public.terravale_divine_dm_save_patron(uuid,jsonb,uuid),public.terravale_divine_dm_save_boon(uuid,jsonb,uuid,boolean),public.terravale_divine_dm_grant_boon(uuid,uuid,boolean,text),public.terravale_divine_dm_set_favour(uuid,uuid,integer,text),public.terravale_divine_dm_set_favour_v282(uuid,uuid,integer,text,boolean),public.terravale_divine_dm_relationship_config(uuid,boolean,text,text,boolean,smallint,smallint),public.terravale_divine_use_boon(uuid),public.terravale_divine_refill_boon(uuid) to authenticated;
