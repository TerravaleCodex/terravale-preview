CREATE OR REPLACE FUNCTION public.terravale_neon_staging_sheet_read(p_character_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
WITH permitted AS MATERIALIZED (
 SELECT c.id,c.campaign_id,c.owner_id,c.name,c.status,c.approved_build,
        ca.name AS campaign_name
 FROM public.characters c
 JOIN public.campaigns ca ON ca.id=c.campaign_id
 WHERE c.id=p_character_id
   AND auth.uid() IS NOT NULL
   AND (c.owner_id=auth.uid() OR authz.is_dm(c.campaign_id))
 LIMIT 1
)
SELECT jsonb_build_object(
  'read_only',true,
  'character',jsonb_build_object(
     'id',c.id,
     'name',c.name,
     'status',c.status,
     'campaign',c.campaign_name,
     'campaign_id',c.campaign_id,
     'access',CASE WHEN c.owner_id=auth.uid() THEN 'owned' ELSE 'dm' END,
     'approved_build',c.approved_build
  ),
  'state',CASE WHEN s.character_id IS NULL THEN NULL ELSE
     to_jsonb(s)-'character_id' END,
  'wallet',coalesce((
    SELECT jsonb_agg(jsonb_build_object('denomination_id',w.denomination_id,
      'quantity',w.quantity) ORDER BY w.denomination_id)
    FROM public.terravale_character_wallet w WHERE w.character_id=c.id
  ),'[]'::jsonb),
  'item_properties',coalesce((
    SELECT jsonb_agg(jsonb_build_object('item_id',ip.item_id,'properties',ip.properties)
      ORDER BY ip.item_id)
    FROM (SELECT item_id,properties FROM public.character_item_properties
          WHERE character_id=c.id ORDER BY item_id LIMIT 200) ip
  ),'[]'::jsonb)
)
FROM permitted c
LEFT JOIN public.character_state s ON s.character_id=c.id
$function$
;
DO $t$ declare actor uuid; cid uuid; r jsonb; begin
select a."userId",c.id into actor,cid from neon_auth.account a join auth.identities i on i.provider='discord' and i.provider_id=a."accountId" join public.characters c on c.owner_id=i.user_id join public.character_state s on s.character_id=c.id where a."providerId"='discord' limit 1;
if actor is null then raise exception 'fixture missing';end if;
begin
perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',actor)::text,true);
execute 'set local role authenticated';
r:=public.terravale_neon_staging_sheet_read(cid);
if r#>>'{state,updated_at}' is null then raise exception 'version missing';end if;
raise exception 'rollback fixture' using errcode='P1234';
exception when sqlstate 'P1234' then null;end;
execute 'reset role';end $t$;
