DO $t$ declare actor uuid; cid uuid; campaign uuid; v uuid; item text; r jsonb; denied boolean; begin
select a."userId",c.id,c.campaign_id into actor,cid,campaign from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.campaigns ca on ca.id=c.campaign_id and ca.owner_id=i.user_id join public.character_state s on s.character_id=c.id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing'; end if;
begin
execute 'grant execute on function public.terravale_vault_save_item(uuid,uuid,jsonb,jsonb,boolean),public.terravale_vault_issue_item(uuid,uuid,integer),public.terravale_send_item_to_dm_vault(uuid,text,integer),public.terravale_dm_edit_inventory_item(uuid,text,jsonb,jsonb,boolean),public.terravale_item_action(uuid,text,text) to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_vault_save_item(campaign,null,'{"name":"Migration test item","qty":1}','{"max_charges":3,"charges":3,"recovery":"short"}',false);
v:=(r->>'id')::uuid;
r:=public.terravale_vault_issue_item(v,cid,1);
item:=r->>'item_id';
if item is null then raise exception 'issue failed'; end if;
r:=public.terravale_item_action(cid,item,'use');
if (r#>>'{properties,charges}')::integer is distinct from 2 then raise exception 'charge use failed'; end if;
r:=public.terravale_send_item_to_dm_vault(cid,item,1);
if (r->>'sent')::boolean is distinct from true then raise exception 'return failed'; end if;
r:=public.terravale_dm_edit_inventory_item(cid,'','{"name":"Migration edit","qty":1}','{}',false);
item:=r->>'item_id';
if item is null then raise exception 'edit failed'; end if;
perform public.terravale_dm_edit_inventory_item(cid,item,'{}','{}',true);
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_vault_save_item(campaign,null,'{"name":"Denied","qty":1}','{}',false); exception when insufficient_privilege or invalid_authorization_specification then denied:=true; end;
if not denied then raise exception 'unlinked write accepted'; end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null; end;
execute 'reset role'; end $t$;
grant execute on function public.terravale_vault_save_item(uuid,uuid,jsonb,jsonb,boolean),public.terravale_vault_issue_item(uuid,uuid,integer),public.terravale_send_item_to_dm_vault(uuid,text,integer),public.terravale_dm_edit_inventory_item(uuid,text,jsonb,jsonb,boolean),public.terravale_item_action(uuid,text,text) to authenticated;
