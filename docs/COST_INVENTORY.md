# SYNERGIA Zero-Cost & Free-Tier Inventory

| Layer | Local / Free Default | Live / Free-Tier Cloud Deployment | Commercial / Paid Required? |
| :--- | :--- | :--- | :--- |
| Frontend Hosting | Vite dev/preview on localhost | Vercel Hobby ([https://synergia-zeta.vercel.app](https://synergia-zeta.vercel.app)) | **No (\$0)** |
| Backend Runtime | Spring Boot 4.2 + Java 25 LTS local | Render Free Docker Web Service ([https://synergia-api.onrender.com](https://synergia-api.onrender.com)) | **No (\$0)** |
| Database | PostgreSQL 17/18 (Docker or binary) | Neon / Supabase / Render Free PostgreSQL | **No (\$0)** |
| Cache & Rate Limit | In-process Caffeine cache (built-in) | Valkey 8 Docker or Upstash Free Redis | **No (\$0)** |
| Object Storage | Local disk (`LocalFileStorageAdapter`) | Disabled (`none`) or Cloudflare R2 (10 GB free S3 API) | **No (\$0)** |
| Email / Verification | In-app notifications + 8 Recovery Codes | Disabled (`none`), Mailpit locally, or Resend free tier | **No (\$0)** |
| Skill & Challenge Matching | Deterministic Java scoring (`MatchingService`) | Same (100% deterministic, zero LLM API calls) | **No (\$0)** |
| Payment Processing | Disabled (`paymentsEnabled = false`) | Informational off-platform metadata only | **Out of Scope (\$0)** |
