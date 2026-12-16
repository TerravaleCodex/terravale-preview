CREATE OR REPLACE FUNCTION public.terravale_dm_decide_character_level_up(target_request uuid, approve_level boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 actor uuid := (select auth.uid());
 req public.approval_requests%rowtype;
 ch public.characters%rowtype;
 from_lv integer; to_lv integer; current_lv integer;
 new_build jsonb; decided_status text;
begin
 if actor is null or not exists(
  select 1 from auth.identities where user_id=actor and provider='discord'
 ) then
  raise exception 'Verified Discord sign-in required' using errcode='28000';
 end if;
 if approve_level is null then
  raise exception 'A decision is required' using errcode='22023';
 end if;
 select * into req from public.approval_requests where id=target_request for update;
 if not found or req.proposed_changes->>'kind' <> 'level_up' then
  raise exception 'Level-up request not found' using errcode='22023';
 end if;
 select * into ch from public.characters where id=req.character_id for update;
 if not found or not authz.is_dm(ch.campaign_id) then
  raise exception 'Campaign DM access required' using errcode='42501';
 end if;
if coalesce(ch.approved_build->>'class','') not in ('Barbarian','Fighter','Monk','Rogue') or exists(select 1 from public.terravale_spellbook_rule_pins where character_id=ch.id) then raise exception 'Class-specific advancement required' using errcode='22023';end if;
 if req.status<>'pending' then
  return jsonb_build_object('id',req.id,'status',req.status,
    'already_decided',true);
 end if;
 if ch.status <> 'approved' or ch.owner_id is distinct from req.requester_id
  or coalesce(req.proposed_changes->>'from_level','') !~ '^([1-9]|1[0-9]|20)$'
  or coalesce(req.proposed_changes->>'to_level','') !~ '^([1-9]|1[0-9]|20)$'
  or coalesce(ch.approved_build->>'level','') !~ '^([1-9]|1[0-9]|20)$'
 then raise exception 'Character or level-up request is no longer eligible'
   using errcode='22023'; end if;
 from_lv := (req.proposed_changes->>'from_level')::integer;
 to_lv := (req.proposed_changes->>'to_level')::integer;
 current_lv := (ch.approved_build->>'level')::integer;
 if to_lv<>from_lv+1 or current_lv<>from_lv then
  raise exception 'The character level has changed; review a fresh request'
    using errcode='22023';
 end if;
 if approve_level then
  new_build := jsonb_set(
    jsonb_set(ch.approved_build,'{level}',to_jsonb(to_lv),true),
    '{character,level}',to_jsonb(to_lv),true
  );
  update public.characters set approved_build=new_build where id=ch.id;
  decided_status:='approved';
  insert into public.audit_events(character_id,actor_id,action,previous_value,next_value)
  values(ch.id,actor,'terravale_level_up_approved',
    jsonb_build_object('level',from_lv),
    jsonb_build_object('level',to_lv,'request_id',req.id));
 else
  decided_status:='rejected';
  insert into public.audit_events(character_id,actor_id,action,previous_value,next_value)
  values(ch.id,actor,'terravale_level_up_rejected',
    jsonb_build_object('level',from_lv),
    jsonb_build_object('level',from_lv,'request_id',req.id));
 end if;
 update public.approval_requests
 set status=decided_status,
     resolution_note=case when approve_level
        then 'Level-up approved by campaign DM'
        else 'Level-up declined by campaign DM' end
 where id=req.id;
 return jsonb_build_object('id',req.id,'status',decided_status,
  'already_decided',false,'from_level',from_lv,
  'to_level',case when approve_level then to_lv else from_lv end);
end $function$
;
CREATE OR REPLACE FUNCTION public.terravale_request_character_level_up(target_character uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 actor uuid := (select auth.uid());
 ch public.characters%rowtype;
 lv integer;
 pending public.approval_requests%rowtype;
 out_id uuid;
begin
 if actor is null or not exists(
  select 1 from auth.identities where user_id=actor and provider='discord'
 ) then
  raise exception 'Verified Discord sign-in required' using errcode='28000';
 end if;
 select * into ch from public.characters where id=target_character for update;
 if not found or ch.owner_id is distinct from actor
   or not authz.is_member(ch.campaign_id) then
  raise exception 'Only the character owner may request advancement'
   using errcode='42501';
 end if;
if coalesce(ch.approved_build->>'class','') not in ('Barbarian','Fighter','Monk','Rogue') or exists(select 1 from public.terravale_spellbook_rule_pins where character_id=ch.id) then raise exception 'Class-specific advancement required' using errcode='22023';end if;
 if ch.status<>'approved' then
  raise exception 'First character approval is required before advancement'
    using errcode='22023';
 end if;
 if coalesce(ch.approved_build->>'level','') !~ '^([1-9]|1[0-9]|20)$' then
  raise exception 'Current level is invalid' using errcode='22023';
 end if;
 lv := (ch.approved_build->>'level')::integer;
 if lv>=20 then raise exception 'Level 20 is the maximum' using errcode='22023'; end if;
 select * into pending from public.approval_requests
 where character_id=ch.id and status='pending' and proposed_changes->>'kind'='level_up'
 order by created_at desc limit 1;
 if found then
  if (pending.proposed_changes->>'from_level')::integer=lv
    and (pending.proposed_changes->>'to_level')::integer=lv+1 then
   return jsonb_build_object('id',pending.id,'pending',true,'already_requested',true,
     'from_level',lv,'to_level',lv+1);
  end if;
  raise exception 'An earlier level-up request still requires DM review'
    using errcode='22023';
 end if;
 insert into public.approval_requests(character_id,requester_id,proposed_changes,status)
 values(ch.id,actor,
   jsonb_build_object('kind','level_up','from_level',lv,'to_level',lv+1),
   'pending') returning id into out_id;
 return jsonb_build_object('id',out_id,'pending',true,'already_requested',false,
  'from_level',lv,'to_level',lv+1);
end $function$
;
GRANT EXECUTE ON FUNCTION public.terravale_dm_approve_initial_character(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.terravale_request_character_level_up(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.terravale_dm_decide_character_level_up(uuid,boolean) TO authenticated;
DO $t$ declare actor uuid; owner uuid; camp uuid; cid uuid; req uuid; r jsonb; cl text; begin
select a."userId",i.user_id into actor,owner from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.campaigns c on c.owner_id=i.user_id where a."providerId"='discord' and not exists(select 1 from public.terravale_system_campaigns s where s.campaign_id=c.id) limit 1;
if actor is null then raise exception 'fixture missing';end if;
foreach cl in array array['Barbarian','Fighter','Monk','Rogue','Bard'] loop
begin
execute 'reset role';perform set_config('request.jwt.claims','{}',true);
insert into public.campaigns(name,owner_id) values('Lifecycle rollback '||cl,owner) returning id into camp;
insert into public.characters(campaign_id,owner_id,name,status,approved_build) values(camp,owner,'Lifecycle fixture','draft',jsonb_build_object('class',cl,'level',1,'character',jsonb_build_object('className',cl,'level',1,'ancestry','Human','maxHp',10))) returning id into cid;
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);execute 'set local role authenticated';
r:=public.terravale_dm_approve_initial_character(cid);if r->>'approved' is distinct from 'true' then raise exception 'approval failed';end if;
if cl='Bard' then
begin perform public.terravale_request_character_level_up(cid);raise exception 'caster bypass accepted';exception when invalid_parameter_value then null;end;
else
r:=public.terravale_request_character_level_up(cid);req:=(r->>'id')::uuid;
if public.terravale_request_character_level_up(cid)->>'id' is distinct from req::text then raise exception 'duplicate request';end if;
r:=public.terravale_dm_decide_character_level_up(req,false);if r->>'status' is distinct from 'rejected' then raise exception 'rejection failed';end if;
r:=public.terravale_request_character_level_up(cid);req:=(r->>'id')::uuid;
r:=public.terravale_dm_decide_character_level_up(req,true);if r->>'status' is distinct from 'approved' or r->>'to_level' is distinct from '2' then raise exception 'advancement failed';end if;
execute 'reset role';if not exists(select 1 from public.characters where id=cid and approved_build->>'level'='2') then raise exception 'persistence failed';end if;execute 'set local role authenticated';
end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
begin perform public.terravale_dm_approve_initial_character(cid);raise exception 'unauthorized approval accepted';exception when insufficient_privilege or invalid_authorization_specification then null;end;
raise exception 'rollback fixture' using errcode='P1234';exception when sqlstate 'P1234' then null;end;end loop;execute 'reset role';end $t$;
