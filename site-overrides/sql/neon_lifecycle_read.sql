CREATE OR REPLACE FUNCTION public.terravale_neon_lifecycle_read(p_character uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
declare actor uuid:=auth.uid(); c public.characters%rowtype; dm boolean;
begin
if actor is null or not exists(select 1 from auth.identities where user_id=actor and provider='discord') then raise exception 'Verified account required' using errcode='28000';end if;
select * into c from public.characters where id=p_character;
dm:=coalesce(authz.is_dm(c.campaign_id),false);
if c.id is null or not coalesce(authz.is_member(c.campaign_id),false) or not(dm or coalesce(c.owner_id=actor,false)) then raise exception 'Character owner or DM required' using errcode='42501';end if;
return jsonb_build_object('character_id',c.id,'status',c.status,'owner',coalesce(c.owner_id=actor,false),'dm',dm,'incomplete',coalesce(c.approved_build->>'neon_incomplete_draft'='true',false),'class',c.approved_build->>'class','level',c.approved_build->>'level','requests',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'changes',r.proposed_changes)) from public.approval_requests r where r.character_id=c.id and r.status='pending' and r.proposed_changes->>'kind'='level_up'),'[]'::jsonb));
end $f$;
REVOKE ALL ON FUNCTION public.terravale_neon_lifecycle_read(uuid) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.terravale_neon_lifecycle_read(uuid) TO authenticated;
DO $t$ declare actor uuid; cid uuid; r jsonb; begin
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);execute 'set local role authenticated';
r:=public.terravale_neon_lifecycle_read(cid);if r->>'character_id' is distinct from cid::text or r->>'owner' is distinct from 'true' then raise exception 'read failed';end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
begin perform public.terravale_neon_lifecycle_read(cid);raise exception 'unauthorized read accepted';exception when insufficient_privilege or invalid_authorization_specification then null;end;
raise exception 'rollback fixture' using errcode='P1234';exception when sqlstate 'P1234' then null;end;execute 'reset role';end $t$;
