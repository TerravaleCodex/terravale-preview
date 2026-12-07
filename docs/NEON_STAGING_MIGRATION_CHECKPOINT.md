# Neon staging migration checkpoint

- Staging branch: br-wandering-queen-bg2v6gjp.
- Applied v299, v300, v301, v302, v303, v304, v306, v317 SQL in one transaction (60 statements), translating the Supabase anon role to Neon anonymous. v305 not applied. Write RPCs remain locked.
- Verified nine new tables with RLS, 658 catalogue entries, 80 known and 80 prepared progression rows.
- Compared all 60 live application tables: 39 exact content checksum matches; 21 differences. No missing application tables.
- Preserved 229 live records from the 21 differing tables in migration_vault.source_rows, batch supabase-live-2026-12-07. Source and archive counts/checksums matched for all 21 tables, including empty tables. Authenticated and anonymous schema usage and table SELECT denied.
- Do not treat this archive as a live synchronization or a substitute for final consistent backup. Do not merge synthetic staging rows into production. Reconcile by primary key and ownership on isolated cutover candidate; preserve new Neon-only schema separately.
- Storage objects and auth migration require separate verification. Production unchanged. No private records in GitHub.
