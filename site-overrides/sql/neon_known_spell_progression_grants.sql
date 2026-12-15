GRANT EXECUTE ON FUNCTION public.terravale_pin_initial_spell_rules(uuid,text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.terravale_submit_initial_spells(uuid,text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.terravale_dm_decide_initial_spells(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.terravale_submit_spell_advancement(uuid,integer,text[],text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.terravale_dm_decide_spell_advancement(uuid,boolean) TO authenticated;
DO $t$ declare actor uuid; owner uuid; camp uuid; cid uuid; initial_ids text[]; next_id text; r jsonb; proposal uuid; cl text; ed text; k int; ct int; nk int; nc int; additions text[]; begin
select a."userId",i.user_id into actor,owner from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.campaigns c on c.owner_id=i.user_id where a."providerId"='discord' and not exists(select 1 from public.terravale_system_campaigns s where s.campaign_id=c.id) limit 1;
if actor is null then raise exception 'fixture missing';end if;
foreach cl in array array['Bard','Ranger','Sorcerer','Warlock'] loop
foreach ed in array array['2014','2024'] loop
begin
execute 'reset role';
perform set_config('request.jwt.claims','{}',true);
insert into public.campaigns(name,owner_id) values('Neon rollback fixture '||cl||' '||ed,owner) returning id into camp;
select known_limit,cantrip_limit into k,ct from public.terravale_spell_selection_rules where class_name=cl and character_level=1;
select known_limit,cantrip_limit into nk,nc from public.terravale_spell_selection_rules where class_name=cl and character_level=2;
select coalesce(array_agg(id),array[]::text[]) into initial_ids from ((select id from public.terravale_spell_selection_catalog where edition=ed and level=0 and classes?cl order by id limit ct) union all (select id from public.terravale_spell_selection_catalog where edition=ed and level=1 and classes?cl order by id limit k)) t;
select coalesce(array_agg(id),array[]::text[]) into additions from ((select id from public.terravale_spell_selection_catalog where edition=ed and level=0 and classes?cl and not(id=any(initial_ids)) order by id limit (nc-ct)) union all (select id from public.terravale_spell_selection_catalog where edition=ed and level=1 and classes?cl and not(id=any(initial_ids)) order by id limit (nk-k))) t;
insert into public.characters(campaign_id,owner_id,name,status,approved_build) values(camp,owner,'Neon spell rollback fixture','approved',jsonb_build_object('class',cl,'level',1,'character',jsonb_build_object('className',cl,'level',1,'ancestry','Human','maxHp',8))) returning id into cid;
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);execute 'set local role authenticated';
r:=public.terravale_pin_initial_spell_rules(cid,array[ed]);if r->>'pinned' is distinct from 'true' then raise exception 'pin failed';end if;
begin perform public.terravale_submit_initial_spells(cid,array['invalid-spell']);raise exception 'invalid spell accepted';exception when invalid_parameter_value then null;end;
r:=public.terravale_submit_initial_spells(cid,initial_ids);proposal:=(r->>'id')::uuid;
r:=public.terravale_dm_decide_initial_spells(proposal,true);if r->>'status' is distinct from 'approved' then raise exception 'initial approval failed';end if;
r:=public.terravale_submit_spell_advancement(cid,1,additions,array[]::text[]);proposal:=(r->>'id')::uuid;
r:=public.terravale_dm_decide_spell_advancement(proposal,true);if r->>'status' is distinct from 'approved' then raise exception 'advancement failed';end if;
execute 'reset role';if not exists(select 1 from public.terravale_spellbook_records where character_id=cid and revision=2 and approved_level=2 and learned ?& additions) then raise exception 'persistence failed';end if;
if not exists(select 1 from public.characters where id=cid and approved_build->>'level'='2' and approved_build#>>'{character,level}'='2') then raise exception 'character progression failed';end if;
execute 'set local role authenticated';perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
begin perform public.terravale_submit_initial_spells(cid,initial_ids);raise exception 'unauthorised accepted';exception when insufficient_privilege or invalid_authorization_specification then null;end;
raise exception 'rollback fixture' using errcode='P1234';exception when sqlstate 'P1234' then null;end;
end loop;end loop;execute 'reset role';end $t$;
