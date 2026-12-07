-- Staging only; authenticated RPCs, no direct table writes.
DO $t$ declare actor uuid; cid uuid; ch uuid; party uuid; result jsonb; denied boolean; begin
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.campaigns c on c.owner_id=i.user_id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'DM fixture missing'; end if;
select id into ch from public.characters where campaign_id=cid limit 1;
begin
execute 'grant execute on function public.terravale_get_user_preferences(),public.terravale_set_user_appearance(text,text),public.terravale_set_tutorial_progress(integer,boolean),public.terravale_list_campaign_parties(uuid),public.terravale_create_campaign_party(uuid,text),public.terravale_assign_campaign_party(uuid,uuid,uuid),public.terravale_set_campaign_spell_policy(uuid,text,boolean,text[],integer) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
result:=public.terravale_get_user_preferences();
perform public.terravale_set_user_appearance('classic','velvet');
perform public.terravale_set_tutorial_progress(2,false);
party:=public.terravale_create_campaign_party(cid,'Migration test '||gen_random_uuid()::text);
if ch is not null then perform public.terravale_assign_campaign_party(cid,ch,party); end if;
result:=public.terravale_list_campaign_parties(cid);
if not exists(select 1 from jsonb_array_elements(result) e where e->>'id'=party::text) then raise exception 'party not found'; end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_get_user_preferences(); exception when invalid_authorization_specification then denied:=true; end;
if not denied then raise exception 'unlinked preference access'; end if;
denied:=false; begin perform public.terravale_create_campaign_party(cid,'Denied'); exception when insufficient_privilege then denied:=true; end;
if not denied then raise exception 'unlinked party access'; end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null; end;
execute 'reset role'; end $t$;
grant execute on function public.terravale_get_user_preferences(),public.terravale_set_user_appearance(text,text),public.terravale_set_tutorial_progress(integer,boolean),public.terravale_list_campaign_parties(uuid),public.terravale_create_campaign_party(uuid,text),public.terravale_assign_campaign_party(uuid,uuid,uuid),public.terravale_set_campaign_spell_policy(uuid,text,boolean,text[],integer) to authenticated;
