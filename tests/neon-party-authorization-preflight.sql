-- Run only against isolated Neon audit branch, as database owner.
-- Read-only assertions; session settings are local to the statement.
DO $audit$ DECLARE linked uuid; campaign uuid; BEGIN
SELECT a."userId",c.id INTO linked,campaign FROM neon_auth.account a JOIN auth.identities i ON i.provider='discord' AND i.provider_id=a."accountId" JOIN public.campaigns c ON c.owner_id=i.user_id WHERE a."providerId"='discord' ORDER BY c.id LIMIT 1;
IF linked IS NULL OR campaign IS NULL THEN RAISE EXCEPTION 'missing linked DM fixture'; END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',linked)::text,true);
EXECUTE 'SET LOCAL ROLE authenticated';
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'identity mapping failed'; END IF;
IF authz.is_dm(campaign) IS DISTINCT FROM true THEN RAISE EXCEPTION 'DM mapping failed'; END IF;
IF has_function_privilege(current_user,'public.terravale_create_campaign_party(uuid,text)','EXECUTE') THEN RAISE EXCEPTION 'premature execute grant'; END IF;
IF has_table_privilege(current_user,'public.terravale_campaign_parties','INSERT') THEN RAISE EXCEPTION 'direct write grant'; END IF;
PERFORM set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
IF auth.uid() IS NOT NULL OR authz.is_dm(campaign) IS TRUE THEN RAISE EXCEPTION 'unlinked identity accepted'; END IF;
EXECUTE 'RESET ROLE';
END $audit$;
