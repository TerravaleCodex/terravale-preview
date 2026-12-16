CREATE OR REPLACE FUNCTION public.terravale_neon_campaign_spell_policy_read(p_campaign uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
declare actor uuid:=auth.uid(); p public.terravale_campaign_spell_policy%rowtype;
begin
if actor is null or not exists(select 1 from auth.identities where user_id=actor and provider='discord') or not coalesce(authz.is_dm(p_campaign),false) then raise exception 'Verified campaign DM required' using errcode='42501';end if;
if not exists(select 1 from public.campaigns where id=p_campaign) then raise exception 'Campaign unavailable' using errcode='42501';end if;
select * into p from public.terravale_campaign_spell_policy where campaign_id=p_campaign;
return case when found then to_jsonb(p) else jsonb_build_object('campaign_id',p_campaign,'revision',0,'ruleset',null,'override_catalogues',false,'editions',jsonb_build_array()) end;
end $f$;
REVOKE ALL ON FUNCTION public.terravale_neon_campaign_spell_policy_read(uuid) FROM PUBLIC, anonymous; GRANT EXECUTE ON FUNCTION public.terravale_neon_campaign_spell_policy_read(uuid) TO authenticated;
DO $t$ declare actor uuid; cid uuid; r jsonb; saved jsonb; begin
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.campaigns c on c.owner_id=i.user_id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);execute 'set local role authenticated';
r:=public.terravale_neon_campaign_spell_policy_read(cid);
saved:=public.terravale_set_campaign_spell_policy(cid,'2024',false,array['2024'],(r->>'revision')::integer);
if saved->>'ruleset'<>'2024' or (saved->>'revision')::integer<>(r->>'revision')::integer+1 then raise exception 'policy save failed';end if;
if public.terravale_neon_campaign_spell_policy_read(cid)->>'revision' is distinct from saved->>'revision' then raise exception 'readback failed';end if;
begin perform public.terravale_set_campaign_spell_policy(cid,'2014',false,array['2014'],(r->>'revision')::integer);raise exception 'stale save accepted';exception when serialization_failure then null;end;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
begin perform public.terravale_neon_campaign_spell_policy_read(cid);raise exception 'unauthorised read accepted';exception when insufficient_privilege then null;end;
raise exception 'rollback fixture' using errcode='P1234';exception when sqlstate 'P1234' then null;end;execute 'reset role';end $t$;
