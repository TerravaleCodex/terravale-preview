CREATE OR REPLACE FUNCTION public.terravale_neon_spellbook_workflow_read(p_character uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
declare actor uuid:=auth.uid(); ch public.characters%rowtype; pin public.terravale_spellbook_rule_pins%rowtype; book public.terravale_spellbook_records%rowtype; cl text; lvl integer; dm boolean; ed text[];
begin
if actor is null or not exists(select 1 from auth.identities where user_id=actor and provider='discord') then raise exception 'Verified account required' using errcode='28000';end if;
select * into ch from public.characters where id=p_character;
dm:=coalesce(authz.is_dm(ch.campaign_id),false);
if ch.id is null or not coalesce(authz.is_member(ch.campaign_id),false) or not (dm or coalesce(ch.owner_id=actor,false)) then raise exception 'Character owner or campaign DM required' using errcode='42501';end if;
select * into pin from public.terravale_spellbook_rule_pins where character_id=ch.id;
select * into book from public.terravale_spellbook_records where character_id=ch.id;
cl:=ch.approved_build->>'class';
if coalesce(ch.approved_build->>'level','') ~ '^(20|1[0-9]|[1-9])$' then lvl:=(ch.approved_build->>'level')::integer;end if;
ed:=coalesce(pin.editions,array[]::text[]);
return jsonb_build_object('character_id',ch.id,'owner',coalesce(ch.owner_id=actor,false),'dm',dm,'class',cl,'level',lvl,'status',ch.status,'pin',case when pin.character_id is not null then jsonb_build_object('editions',ed,'class',pin.class_name,'rules_revision',pin.rules_revision) else null end,'book',case when book.character_id is not null then to_jsonb(book) else null end,'rules',coalesce((select jsonb_agg(to_jsonb(r) order by r.character_level) from public.terravale_spell_selection_rules r where r.class_name=cl and r.character_level in(lvl,lvl+1)),'[]'::jsonb),'catalogue',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'identity',s.identity,'level',s.level,'edition',s.edition) order by s.level,s.identity,s.edition) from public.terravale_spell_selection_catalog s where s.classes?cl and s.edition=any(ed) and s.level<=coalesce((select max_spell_level from public.terravale_spell_selection_rules where class_name=cl and character_level=least(20,coalesce(lvl,1)+1)),1)),'[]'::jsonb),'initial_proposals',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'choices',p.choices,'status',p.status)) from public.terravale_spellbook_proposals p where p.character_id=ch.id and p.status='pending' and p.kind='initial'),'[]'::jsonb),'advancement_requests',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'choices',r.proposed_changes,'status',r.status)) from public.approval_requests r where r.character_id=ch.id and r.status='pending' and r.proposed_changes->>'kind'='spell_level_up'),'[]'::jsonb));
end $f$;
REVOKE ALL ON FUNCTION public.terravale_neon_spellbook_workflow_read(uuid) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.terravale_neon_spellbook_workflow_read(uuid) TO authenticated;
DO $t$ declare actor uuid; cid uuid; r jsonb; begin
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);execute 'set local role authenticated';
r:=public.terravale_neon_spellbook_workflow_read(cid);if r->>'character_id' is distinct from cid::text or r->>'owner' is distinct from 'true' then raise exception 'read failed';end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
begin perform public.terravale_neon_spellbook_workflow_read(cid);raise exception 'unauthorized read accepted';exception when insufficient_privilege or invalid_authorization_specification then null;end;
raise exception 'rollback fixture' using errcode='P1234';exception when sqlstate 'P1234' then null;end;execute 'reset role';end $t$;
