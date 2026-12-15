CREATE OR REPLACE FUNCTION public.create_campaign_join_code(target_campaign uuid, days_valid integer DEFAULT 7, allowed_uses integer DEFAULT 1)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
 entropy bytea;
 code text;
 i integer;
 attempt integer;
begin
 if (select auth.uid()) is null or not authz.is_dm(target_campaign)
   then raise exception 'Campaign DM required'; end if;
 if days_valid not between 1 and 30 or allowed_uses not between 1 and 100
   then raise exception 'Invalid invite limits'; end if;

 for attempt in 1..12 loop
   entropy := uuid_send(gen_random_uuid());
   code := 'TV-';
   for i in 0..5 loop
     -- Exactly 32 symbols; each byte maps without modulo bias.
     code := code || substr(alphabet, 1 + (get_byte(entropy,i) % 32), 1);
   end loop;
   begin
     insert into public.campaign_invites
       (campaign_id,code_hash,created_by,expires_at,max_uses)
     values
       (target_campaign, encode(sha256(convert_to(code,'UTF8')),'hex'),
        (select auth.uid()), now()+make_interval(days=>days_valid),allowed_uses);
     return code;
   exception when unique_violation then
     -- Avoid reusing even a revoked or expired code.
     continue;
   end;
 end loop;
 raise exception 'Unable to issue a unique campaign code; retry';
end;
$function$;
CREATE OR REPLACE FUNCTION public.terravale_neon_campaign_create(p_name text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
declare actor uuid:=auth.uid(); c public.campaigns%rowtype;
begin
if actor is null or not authz.is_site_dm() or not exists(select 1 from auth.identities where user_id=actor and provider='discord') then raise exception 'Verified site DM required' using errcode='42501';end if;
if length(btrim(coalesce(p_name,''))) not between 1 and 100 then raise exception 'Invalid campaign name' using errcode='22023';end if;
insert into public.campaigns(name,owner_id) values(btrim(p_name),actor) returning * into c;
return to_jsonb(c);
end; $f$;
CREATE OR REPLACE FUNCTION public.terravale_neon_campaign_update(p_campaign uuid,p_patch jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
declare c public.campaigns%rowtype; k text; v jsonb; maxlen integer;
begin
if auth.uid() is null or not coalesce(authz.is_dm(p_campaign),false) then raise exception 'Campaign DM required' using errcode='42501';end if;
if exists(select 1 from public.terravale_system_campaigns where campaign_id=p_campaign) then raise exception 'System campaign protected' using errcode='42501';end if;
if p_patch is null or jsonb_typeof(p_patch)<>'object' or p_patch='{}'::jsonb then raise exception 'Invalid patch' using errcode='22023';end if;
for k,v in select key,value from jsonb_each(p_patch) loop
maxlen:=case when k='long_description' then 12000 when k='description' then 2000 else 100 end;
if k not in ('name','description','long_description','theme','genre') or jsonb_typeof(v)<>'string' or length(v#>>'{}')>maxlen then raise exception 'Invalid campaign field' using errcode='22023';end if;
end loop;
if p_patch?'name' and length(btrim(p_patch->>'name'))=0 then raise exception 'Name required' using errcode='22023';end if;
update public.campaigns set name=coalesce(p_patch->>'name',name),description=coalesce(p_patch->>'description',description),long_description=coalesce(p_patch->>'long_description',long_description),theme=coalesce(p_patch->>'theme',theme),genre=coalesce(p_patch->>'genre',genre) where id=p_campaign returning * into c;
return to_jsonb(c);
end; $f$;
REVOKE ALL ON FUNCTION public.terravale_neon_campaign_create(text) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.terravale_neon_campaign_create(text) TO authenticated;
REVOKE ALL ON FUNCTION public.terravale_neon_campaign_update(uuid,jsonb) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.terravale_neon_campaign_update(uuid,jsonb) TO authenticated;
REVOKE ALL ON FUNCTION public.create_campaign_join_code(uuid,integer,integer) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.create_campaign_join_code(uuid,integer,integer) TO authenticated;
REVOKE ALL ON FUNCTION public.join_campaign_by_code(text) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.join_campaign_by_code(text) TO authenticated;
REVOKE ALL ON FUNCTION public.terravale_leave_campaign(uuid) FROM PUBLIC, anonymous;
GRANT EXECUTE ON FUNCTION public.terravale_leave_campaign(uuid) TO authenticated;
DO $t$ declare actor uuid; owner uuid; cid uuid; r jsonb; code text; begin
select a."userId",i.user_id into actor,owner from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.campaigns c on c.owner_id=i.user_id where a."providerId"='discord' and not exists(select 1 from public.terravale_system_campaigns s where s.campaign_id=c.id) limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);execute 'set local role authenticated';
r:=public.terravale_neon_campaign_create('Neon campaign rollback test');cid:=(r->>'id')::uuid;
if r->>'owner_id' is distinct from owner::text then raise exception 'owner mismatch';end if;
r:=public.terravale_neon_campaign_update(cid,'{"theme":"Test theme","description":"Test description"}');
if r->>'theme' is distinct from 'Test theme' then raise exception 'update failed';end if;
begin perform public.terravale_neon_campaign_update(cid,'{"owner_id":"00000000-0000-4000-8000-000000000001"}');raise exception 'unsafe patch accepted';exception when invalid_parameter_value then null;end;
code:=public.create_campaign_join_code(cid,7,2);
if code !~ '^TV-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$' or public.join_campaign_by_code(code) is distinct from cid then raise exception 'invite failed';end if;
begin perform public.terravale_leave_campaign(cid);raise exception 'owner departure accepted';exception when insufficient_privilege then null;end;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
begin perform public.terravale_neon_campaign_update(cid,'{"name":"Forbidden"}');raise exception 'unauthorized update accepted';exception when insufficient_privilege then null;end;
begin perform public.terravale_neon_campaign_create('Forbidden');raise exception 'unauthorized creation accepted';exception when insufficient_privilege then null;end;
raise exception 'rollback fixture' using errcode='P1234';exception when sqlstate 'P1234' then null;end;execute 'reset role';end; $t$;
