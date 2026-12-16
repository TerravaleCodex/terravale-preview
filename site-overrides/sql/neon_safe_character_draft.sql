CREATE OR REPLACE FUNCTION public.terravale_neon_create_character_draft(p_campaign uuid,p_name text,p_ancestry text,p_class text,p_backstory text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
declare actor uuid:=auth.uid(); cid uuid; n text:=btrim(coalesce(p_name,'')); an text:=btrim(coalesce(p_ancestry,'')); cl text:=btrim(coalesce(p_class,''));
begin
if actor is null or not exists(select 1 from auth.identities where user_id=actor and provider='discord') or not coalesce(authz.is_member(p_campaign),false) then raise exception 'Verified campaign membership required' using errcode='42501';end if;
if exists(select 1 from public.terravale_system_campaigns where campaign_id=p_campaign) then raise exception 'Use dedicated demo creation workflow' using errcode='22023';end if;
if length(n) not between 1 and 100 or length(an) not between 2 and 80 or length(cl) not between 2 and 80 or length(coalesce(p_backstory,''))>12000 then raise exception 'Invalid draft details' using errcode='22023';end if;
if cl not in ('Barbarian','Bard','Cleric','Druid','Fighter','Monk','Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard') then raise exception 'Class requires dedicated creation workflow' using errcode='22023';end if;
perform pg_advisory_xact_lock(hashtextextended(p_campaign::text||':'||actor::text,0));
insert into public.characters(campaign_id,owner_id,name,status,approved_build,sheet_visible_to_party) values(p_campaign,actor,n,'draft',jsonb_build_object('level',1,'ancestry',an,'class',cl,'summary',coalesce(p_backstory,''),'character',jsonb_build_object('name',n,'level',1,'ancestry',an,'className',cl,'backstory',coalesce(p_backstory,''),'campaign',p_campaign),'neon_incomplete_draft',true),false) returning id into cid;
return jsonb_build_object('id',cid,'status','draft','requires_build_review',true);
end $f$;
CREATE OR REPLACE FUNCTION public.terravale_dm_approve_initial_character(target_character uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 actor uuid := (select auth.uid());
 ch public.characters%rowtype;
begin
 if actor is null or not exists (
  select 1 from auth.identities where user_id=actor and provider='discord'
 ) then
  raise exception 'Verified Discord sign-in required' using errcode='28000';
 end if;
 select * into ch from public.characters where id=target_character for update;
 if not found or not authz.is_dm(ch.campaign_id) then
  raise exception 'Campaign DM access required' using errcode='42501';
 end if;
 if ch.approved_build->>'neon_incomplete_draft'='true' then raise exception 'Complete and validate the character build before approval' using errcode='22023';end if;
 if ch.status='approved' then
  return jsonb_build_object('approved',true,'already_approved',true,'id',ch.id);
 end if;
 if ch.status<>'draft' or ch.owner_id is null
   or ch.approved_build->>'level' <> '1' then
  raise exception 'Only an unapproved, player-created level-one character may receive initial approval'
    using errcode='22023';
 end if;
 update public.characters set status='approved' where id=ch.id;
 insert into public.audit_events(character_id,actor_id,action,previous_value,next_value)
 values (ch.id,actor,'terravale_initial_character_approval',
   jsonb_build_object('status',ch.status),
   jsonb_build_object('status','approved','level',1));
 return jsonb_build_object('approved',true,'already_approved',false,'id',ch.id);
end $function$
;
REVOKE ALL ON FUNCTION public.terravale_neon_create_character_draft(uuid,text,text,text,text) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.terravale_neon_create_character_draft(uuid,text,text,text,text) TO authenticated;
DO $t$ declare actor uuid; owner uuid; camp uuid; cid uuid; r jsonb; begin
select a."userId",i.user_id into actor,owner from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.campaigns c on c.owner_id=i.user_id where a."providerId"='discord' and not exists(select 1 from public.terravale_system_campaigns s where s.campaign_id=c.id) limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin
insert into public.campaigns(name,owner_id) values('Neon draft rollback fixture',owner) returning id into camp;
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);execute 'set local role authenticated';
r:=public.terravale_neon_create_character_draft(camp,'Fixture','Human','Fighter','Test');cid:=(r->>'id')::uuid;
if r->>'status' is distinct from 'draft' then raise exception 'creation failed';end if;
begin perform public.terravale_dm_approve_initial_character(cid);raise exception 'incomplete approved';exception when invalid_parameter_value then null;end;
begin perform public.terravale_neon_create_character_draft(camp,'Second','Human','Fighter','');raise exception 'duplicate accepted';exception when unique_violation then null;end;
execute 'reset role';if not exists(select 1 from public.characters c join public.character_state s on s.character_id=c.id where c.id=cid and c.owner_id=owner and c.status='draft' and not c.sheet_visible_to_party) then raise exception 'persistence failed';end if;
execute 'set local role authenticated';perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
begin perform public.terravale_neon_create_character_draft(camp,'Forbidden','Human','Fighter','');raise exception 'unauthorized accepted';exception when insufficient_privilege then null;end;
raise exception 'rollback fixture' using errcode='P1234';exception when sqlstate 'P1234' then null;end;execute 'reset role';end $t$;
