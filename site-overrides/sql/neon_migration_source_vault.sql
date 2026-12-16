-- Restricted source preservation schema. No client access.
-- Applied to Neon staging; never populate with secrets or expose via Data API.
begin;
create schema if not exists migration_vault;
revoke all on schema migration_vault from public,anonymous,authenticated;
create table if not exists migration_vault.source_rows (
 batch text not null, table_name text not null, row_number bigint not null,
 payload jsonb not null, primary key(batch,table_name,row_number)
);
alter table migration_vault.source_rows enable row level security;
revoke all on migration_vault.source_rows from public,anonymous,authenticated;
commit;
