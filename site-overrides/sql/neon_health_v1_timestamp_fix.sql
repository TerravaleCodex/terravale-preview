begin;
create or replace function authz.track_character_state() returns trigger language plpgsql security definer set search_path='' as $f$ begin new.updated_at=greatest(clock_timestamp(),old.updated_at+interval '1 microsecond'); insert into public.audit_events(character_id,actor_id,action,previous_value,next_value) values(new.character_id,auth.uid(),'character_state_update',to_jsonb(old),to_jsonb(new)); return new; end $f$;
CREATE OR REPLACE FUNCTION public.terravale_neon_health_v1(p_character uuid, p_expected_updated_at timestamp with time zone, p_hp integer, p_temp_hp integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=(select auth.uid()); ch public.characters%rowtype; st public.character_state%rowtype; cap integer; stamp timestamptz;
begin
if actor is null then raise exception 'Verified sign-in required' using errcode='28000'; end if;
select * into ch from public.characters where id=p_character for update;
if not found or ch.status is distinct from 'approved' or not coalesce(authz.is_member(ch.campaign_id),false) or not (coalesce(ch.owner_id=actor,false) or coalesce(authz.is_dm(ch.campaign_id),false)) then raise exception 'Character unavailable' using errcode='42501'; end if;
select * into st from public.character_state where character_id=p_character for update;
if not found or p_expected_updated_at is null or st.updated_at is distinct from p_expected_updated_at then raise exception 'State changed; reload' using errcode='40001'; end if;
if ch.approved_build#>>'{character,maxHp}' is null or not (ch.approved_build#>>'{character,maxHp}' ~ '^[0-9]{1,4}$') then raise exception 'Approved HP maximum unavailable' using errcode='22023'; end if;
cap:=(ch.approved_build#>>'{character,maxHp}')::integer;
if p_hp is null or p_temp_hp is null or p_hp not between 0 and cap or p_temp_hp not between 0 and 9999 then raise exception 'Invalid health values' using errcode='22023'; end if;
if coalesce((st.death_saves->>'dead')::boolean,false) or (st.hp=0 and p_hp>0) or (st.hp>0 and p_hp=0) then raise exception 'Use dedicated death and revival workflow' using errcode='22023'; end if;
stamp:=greatest(clock_timestamp(),st.updated_at+interval '1 microsecond');
update public.character_state set hp=p_hp,temp_hp=p_temp_hp,updated_at=stamp where character_id=p_character returning updated_at into stamp;
insert into public.audit_events(character_id,actor_id,action,previous_value,next_value) values(p_character,actor,'neon_health_v1',jsonb_build_object('hp',st.hp,'temp_hp',st.temp_hp),jsonb_build_object('hp',p_hp,'temp_hp',p_temp_hp));
return jsonb_build_object('id',p_character,'hp',p_hp,'temp_hp',p_temp_hp,'updated_at',stamp);
end $function$
;
commit;
