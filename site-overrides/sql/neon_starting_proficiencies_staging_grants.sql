DO $t$ declare actor uuid; cid uuid; lang text; r jsonb; denied boolean; begin
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.campaigns ca on ca.id=c.campaign_id and ca.owner_id=i.user_id left join public.terravale_class_proficiency_rules rules on lower(rules.class_key)=lower(c.approved_build->>'class') where a."providerId"='discord' and coalesce(jsonb_array_length(rules.rule->'slots'),0)=0 and lower(coalesce(c.approved_build->>'ancestry','')) not in ('flügel','flugel') limit 1;
select id into lang from public.terravale_proficiency_catalog where kind='language' and enabled and restricted limit 1;
if actor is null or lang is null then raise exception 'fixture missing';end if;
begin
execute 'grant execute on function public.terravale_save_starting_proficiencies(uuid,text[],text[]),public.terravale_dm_approve_language(uuid,text) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_save_starting_proficiencies(cid,array[]::text[],array[]::text[]);
if (r->>'saved')::boolean is distinct from true then raise exception 'save failed';end if;
execute 'reset role';
update public.terravale_character_proficiencies set pending_languages=jsonb_build_array(jsonb_build_object('id',lang,'status','DM approval required')) where character_id=cid;
execute 'set local role authenticated';
r:=public.terravale_dm_approve_language(cid,lang);
if (r->>'approved')::boolean is distinct from true then raise exception 'approval failed';end if;
denied:=false; begin perform public.terravale_dm_approve_language(cid,lang); exception when invalid_parameter_value then denied:=true;end;
if not denied then raise exception 'duplicate approval accepted';end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false;begin perform public.terravale_save_starting_proficiencies(cid,array[]::text[],array[]::text[]);exception when insufficient_privilege or invalid_authorization_specification then denied:=true;end;
if not denied then raise exception 'unauthorized proficiency save';end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null;end;
execute 'reset role';end $t$;
grant execute on function public.terravale_save_starting_proficiencies(uuid,text[],text[]),public.terravale_dm_approve_language(uuid,text) to authenticated;
