DO $t$ declare actor uuid; r jsonb; denied boolean; begin
select a."userId" into actor from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin
execute 'grant execute on function public.terravale_current_achievement_revision(),public.terravale_demo_curator_labels(),public.terravale_demo_party(),public.terravale_register_ad_dismissal(),public.terravale_set_personal_adblocker(boolean),public.terravale_unlock_verdant_growth() to authenticated';
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
perform public.terravale_current_achievement_revision();
perform public.terravale_demo_curator_labels();
perform public.terravale_demo_party();
r:=public.terravale_register_ad_dismissal();
if not (r ? 'closed_count') then raise exception 'ad result missing';end if;
if (r->>'enabled')::boolean then
 for n in 1..25 loop r:=public.terravale_register_ad_dismissal();end loop;
 r:=public.terravale_set_personal_adblocker(true);
 if (r->>'enabled')::boolean is distinct from true then raise exception 'adblock failed';end if;
else
 raise exception 'ad achievement fixture disabled';
end if;
r:=public.terravale_unlock_verdant_growth();
if (r->>'unlocked')::boolean is distinct from true then raise exception 'verdant failed';end if;
perform set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
denied:=false; begin perform public.terravale_register_ad_dismissal(); exception when invalid_authorization_specification then denied:=true;end;
if not denied then raise exception 'unlinked ad write accepted';end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null;end;
execute 'reset role';end $t$;
grant execute on function public.terravale_current_achievement_revision(),public.terravale_demo_curator_labels(),public.terravale_demo_party(),public.terravale_register_ad_dismissal(),public.terravale_set_personal_adblocker(boolean),public.terravale_unlock_verdant_growth() to authenticated;
