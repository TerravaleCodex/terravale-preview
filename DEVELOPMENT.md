# Terravale — development and deployment

## Workflow
1. Read the current head and locate the specific `site-overrides/` module and test from the relevant workflow/build script. For UI work, prefer a targeted overlay rather than editing generated HTML or replacing the approved source.
2. Preserve native actions, event bindings and authorised RPCs. If introducing a new overlay, register it in `tools/overlay-v239-with-discord.py` and add/update focused regression checks and workflow paths as required.
3. Run `node --check <changed-script>`, matching `node tests/<test>.cjs` or `.mjs` tests, and relevant Python tests. For the whole release use the exact sequence in `.github/workflows/deploy.yml` (approved source assembly, checksum validation, overlay, tests, public-safe verification).
4. Commit to the authorised branch with an accurate description. On relevant `main` pushes GitHub Actions builds the V2 site and deploys the `published/` artifact. Do not manually edit generated Pages output.
5. Check the Actions outcome and the actual live release/build for relevant changes, using bounded checks. The release label and short Git SHA are injected by the build; do not forge them. Documentation-only changes do not require a new app label or manual release.

## Rules, auth and migrations
- Read source-backed rules and approved selections before changing mechanics; preserve class restrictions, canonical resource IDs, rest/recharge rules, and character approval diffs. User/DM actions must remain server-authorised, atomic where required and safe against concurrent writes.
- Keep production Supabase and Neon staging separate. Review migrations in `site-overrides/sql/`, confirm target and application status, and test isolation/RLS. Do not execute proposed SQL as part of a visual change. No default access broadening or automatic production cutover.
- Account IDs are stable public identifiers, separate from account UUIDs and Discord identity. Preserve allocation invariants and do not rerun one-time remaps.
- Storage migration is manual and checksum-verified; see `.github/NEON_STORAGE_MIGRATION.md`. Never expose credentials or make private portraits public. Keep original data until migration and rollback path are verified.
- Validate public output contains only approved public lore/assets and necessary restricted placeholders. Do not publish private canon, character data or review records.
- Use isolated, synthetic or unsaved test cases for resource spending, rests, approval and permissions; avoid real campaign writes.

State completed tests and deployment evidence clearly. Log meaningful decisions in the relevant doc only.
