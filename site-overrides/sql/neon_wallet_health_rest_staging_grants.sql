DO $t$ declare actor uuid; cid uuid; dst uuid; campaign uuid; coin text; st public.character_state%rowtype; r jsonb; denied boolean; begin
select a."userId",c.id,c.campaign_id into actor,cid,campaign from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.character_state s on s.character_id=c.id where a."providerId"='discord' and c.status='approved' and s.hp>0 and not coalesce((s.death_saves->>'dead')::boolean,false) limit 1;
if actor is null then raise exception 'fixture missing'; end if;
select * into st from public.character_state where character_id=cid;
select id into coin from public.terravale_currency_denominations where enabled limit 1;
select id into dst from public.characters where campaign_id=campaign and id<>cid and owner_id is not null and (owner_id=(select owner_id from public.campaigns where id=campaign) or exists(select 1 from public.campaign_members m where m.campaign_id=campaign and m.user_id=characters.owner_id)) limit 1;
if coin is null or dst is null then raise exception 'wallet fixture missing'; end if;
begin
execute 'grant execute on function public.terravale_wallet_self_adjust(uuid,text,integer,text),public.terravale_wallet_adjust(uuid,text,integer,text),public.terravale_wallet_transfer(uuid,uuid,text,integer),public.terravale_item_rest(uuid,text),public.terravale_neon_health_v1(uuid,timestamptz,integer,integer) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_wallet_self_adjust(cid,coin,2,'Migration regression');
if (r->>'saved')::boolean is distinct from true then raise exception 'wallet save failed'; end if;
perform public.terravale_wallet_adjust(cid,coin,1,'Migration regression');
perform public.terravale_wallet_transfer(cid,dst,coin,1);
perform public.terravale_item_rest(cid,'short');
r:=public.terravale_neon_health_v1(cid,st.updated_at,st.hp,st.temp_hp);
denied:=false; begin perform public.terravale_neon_health_v1(cid,st.updated_at,st.hp,st.temp_hp); exception when serialization_failure then denied:=true; end;
if not denied then raise exception 'stale health accepted'; end if;
denied:=false; begin perform public.terravale_neon_health_v1(cid,(r->>'updated_at')::timestamptz,-1,0); exception when invalid_parameter_value then denied:=true; end;
if not denied then raise exception 'negative health accepted'; end if;
perform public.terravale_neon_health_v1(cid,(r->>'updated_at')::timestamptz,st.hp,st.temp_hp);
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_wallet_self_adjust(cid,coin,1,'Denied'); exception when invalid_authorization_specification then denied:=true; end;
if not denied then raise exception 'unlinked wallet accepted'; end if;
raise exception 'rollback test' using errcode='P1234';
exception when sqlstate 'P1234' then null; end;
execute 'reset role'; end $t$;
grant execute on function public.terravale_wallet_self_adjust(uuid,text,integer,text),public.terravale_wallet_adjust(uuid,text,integer,text),public.terravale_wallet_transfer(uuid,uuid,text,integer),public.terravale_item_rest(uuid,text),public.terravale_neon_health_v1(uuid,timestamptz,integer,integer) to authenticated;
