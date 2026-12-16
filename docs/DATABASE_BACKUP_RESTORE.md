# SYNERGIA Database Backup & Restore Guide

SYNERGIA keeps all authoritative application state inside PostgreSQL (`public` schema managed by Flyway migrations `V1` through `V6`):

- `V1__init_schema.sql` — 41 core tables and relational constraints
- `V2__taxonomy_defaults.sql` — Categories and curated skills
- `V3__search_and_performance_indexes.sql` — `pg_trgm` trigram and FTS GIN indexes
- `V4__indian_inr_localization.sql` — `INR` / `Asia/Kolkata` catalog defaults
- `V5__polish_catalog_slugs_and_copy.sql` — Catalog slug/copy alignment & placeholder link cleanup
- `V6__showcase_provenance_and_performance_indexes.sql` — `is_showcase` provenance columns, showcase invite-code cleanup, and composite/partial indexes

## Backup (PostgreSQL `pg_dump`)

### Local / Docker Compose
```bash
docker compose exec -T postgres pg_dump -U synergia -d synergia --format=custom > synergia_backup_$(date +%Y%m%d_%H%M%S).dump
```

### Hosted PostgreSQL (Neon / Supabase / Render)
```bash
pg_dump "$SPRING_DATASOURCE_URL" --format=custom --no-owner > synergia_prod_backup_$(date +%Y%m%d_%H%M%S).dump
```

### Windows Local PostgreSQL Binary
```powershell
& "$env:USERPROFILE\.synergia-local\postgres\bin\pg_dump.exe" -h localhost -p 5432 -U synergia -d synergia -F c -f "synergia_backup.dump"
```

## Restore (`pg_restore`)

### Into a Fresh Database
```bash
createdb -h localhost -p 5432 -U synergia synergia_restored
pg_restore -h localhost -p 5432 -U synergia -d synergia_restored --clean --if-exists --no-owner synergia_backup.dump
```

## Operational Notes
- Back up both the PostgreSQL dump and the local `./uploads` directory (or S3-compatible Backblaze B2 / Cloudflare R2 bucket objects when `SYNERGIA_STORAGE_MODE=r2`) before schema upgrades, since `workspace_attachments` stores object keys pointing to uploaded blobs.
- Render Free instances use ephemeral local storage and run with `SYNERGIA_STORAGE_MODE=disabled` unless an S3-compatible (Backblaze B2 / Cloudflare R2) bucket is configured.
- `spring.jpa.hibernate.ddl-auto=validate` checks Flyway schema alignment on every startup without auto-mutating tables.
