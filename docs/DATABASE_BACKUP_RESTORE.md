# SYNERGIA Database Backup & Restore Guide

SYNERGIA keeps all authoritative application state inside PostgreSQL (`public` schema managed by Flyway migrations `V1__init_schema.sql`, `V2__taxonomy_defaults.sql`, `V3__search_and_performance_indexes.sql`, and `V4__indian_inr_localization.sql`).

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

## Notes for Zero-Cost Cloud Databases
- Always back up both the PostgreSQL database dump and the local `./uploads` directory (or Cloudflare R2 bucket objects when `SYNERGIA_STORAGE_MODE=r2`) before schema upgrades, since attachment metadata (`workspace_attachments`) references object keys in storage.
- Note that Render Free instances have ephemeral disks and configure `SYNERGIA_STORAGE_MODE=disabled` unless Cloudflare R2 (`r2`) is connected.
- Flyway schema validation (`spring.jpa.hibernate.ddl-auto=validate`) verifies migration integrity at every application startup without mutating tables unexpectedly.
