-- Isolated staging transaction test. All mutations and temporary grants roll back.
DO $t$ DECLARE actor uuid; cid uuid; st public.character_state%rowtype; r jsonb; denied boolean; BEGIN
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.character_state s on s.character_id=c.id where a."providerId"='discord' and c.status='approved' and s.hp>0 and not coalesce((s.death_saves->>'dead')::boolean,false) limit 1;
if actor is null then raise exception 'fixture unavailable'; end if;
select * into st from public.character_state where character_id=cid;
begin
execute 'grant execute on function public.terravale_neon_health_v1(uuid,timestamptz,integer,integer) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_neon_health_v1(cid,st.updated_at,st.hp,st.temp_hp);
if r->>'id' is distinct from cid::text then raise exception 'bad result'; end if;
denied:=false; begin perform public.terravale_neon_health_v1(cid,st.updated_at,st.hp,st.temp_hp); exception when serialization_failure then denied:=true; end;
if not denied then raise exception 'stale write accepted'; end if;
denied:=false; begin perform public.terravale_neon_health_v1(cid,(r->>'updated_at')::timestamptz,-1,0); exception when invalid_parameter_value then denied:=true; end;
if not denied then raise exception 'invalid hp accepted'; end if;
r:=public.terravale_neon_health_v1(cid,(r->>'updated_at')::timestamptz,st.hp,st.temp_hp);
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_neon_health_v1(cid,(r->>'updated_at')::timestamptz,st.hp,st.temp_hp); exception when invalid_authorization_specification then denied:=true; end;
if not denied then raise exception 'unlinked actor accepted'; end if;
raise exception 'rollback test changes' using errcode='P1234';
exception when sqlstate 'P1234' then null; end;
execute 'reset role';
if has_function_privilege('authenticated','public.terravale_neon_health_v1(uuid,timestamptz,integer,integer)','EXECUTE') then raise exception 'test grant persisted'; end if;
end $t$;
