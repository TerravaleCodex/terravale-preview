DO $t$ declare actor uuid; cid uuid; r jsonb; prior int; denied boolean; begin
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.campaigns ca on ca.id=c.campaign_id and ca.owner_id=i.user_id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing';end if;
select coalesce((select stacks from public.terravale_divine_canon_burdens where character_id=cid and patron_key='ixi'),0) into prior;
begin
execute 'grant execute on function public.terravale_divine_canon_dm_adjust_burden(uuid,text,smallint,text),public.terravale_divine_canon_dm_set_effect(uuid,text,integer,text),public.terravale_divine_canon_dm_set_relation(uuid,smallint,text),public.terravale_demo_campaign_id() to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_divine_canon_dm_adjust_burden(cid,'ixi',(case when prior=3 then -1 else 1 end)::smallint,'Migration test');
if (r->>'stacks')::int is distinct from prior+(case when prior=3 then -1 else 1 end) then raise exception 'burden failed';end if;
r:=public.terravale_divine_canon_dm_set_effect(cid,'Drunk',2,'Migration test');
if (r->>'stacks')::int is distinct from 2 then raise exception 'effect failed';end if;
r:=public.terravale_divine_canon_dm_set_relation(cid,5::smallint,'Migration test');
if (r->>'entanglement')::int is distinct from 5 then raise exception 'relation failed';end if;
perform public.terravale_demo_campaign_id();
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false;begin perform public.terravale_divine_canon_dm_set_effect(cid,'Drunk',2,'Denied');exception when invalid_authorization_specification or insufficient_privilege then denied:=true;end;
if not denied then raise exception 'unauthorized write';end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null;end;
execute 'reset role';end $t$;
grant execute on function public.terravale_divine_canon_dm_adjust_burden(uuid,text,smallint,text),public.terravale_divine_canon_dm_set_effect(uuid,text,integer,text),public.terravale_divine_canon_dm_set_relation(uuid,smallint,text),public.terravale_demo_campaign_id() to authenticated;
