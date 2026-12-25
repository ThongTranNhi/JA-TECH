# JA-TECH Backend Production Release Runbook

> **Scope:** MVP release preparation (`CP-17`). Do **not** run production migrations, image pushes, or deploys without explicit PM/Backend Owner sign-off.
> All values below use placeholders — never store real secrets, passwords, or `.env` files in Git.

---

## 1. Images & Artifacts

| Target | Purpose | Local Verified Tag / ID |
|---|---|---|
| `runtime` | Non-root API server (`USER node`, `UID=1000`, `node dist/main.js`) | `ja-tech-backend:cp17-local` (`sha256:b3bb1e426a082cefcfa7acb4a45ee381898fb3f68e38fe798c539bf06d9345ac`) |
| `migrate` | One-shot Prisma CLI runner (`npx prisma migrate deploy`) | `ja-tech-backend-migrate:cp17-local` (`sha256:ff40975bbf1ee314a87cd76b333d0793d342821222a01974af1dad7bbb2a4734`) |

Build commands (run inside `JA-TECH/backend/`):
```bash
docker build --target migrate -t <registry>/ja-tech-backend-migrate:<tag> .
docker build --target runtime -t <registry>/ja-tech-backend:<tag> .
```

## 2. Runtime Environment & Volumes

| Variable | Example / Placeholder | Source |
|---|---|---|
| `NODE_ENV` | `production` | Compose / orchestrator |
| `PORT` | `4000` | Compose / orchestrator |
| `DATABASE_URL` | `mysql://<user>:<password>@<db-host>:3306/<db-name>` | Secret Manager / injected `.env` |
| `JWT_ACCESS_SECRET` | `<random-min-32-chars>` | Secret Manager (required at startup) |
| `CORS_ORIGINS` | `https://<frontend-domain>` | Compose / orchestrator |
| `UPLOAD_DIR` | `/app/storage/uploads` | Mounted persistent volume |
| `UPLOAD_MAX_SIZE_MB` | `5` | Compose / orchestrator (Nginx allows `6m` with multipart overhead) |
| `MEDIA_BASE_URL` | `https://<api-or-app-domain>/media` | Compose / orchestrator |
| `TRUST_PROXY` | `1` (topology `client → Nginx → Backend`; default off/`false`) | Compose / orchestrator (do **not** publish port `4000`; only Nginx may reach Backend) |

**Persistent Volume:** Mount host/cloud volume at `/app/storage/uploads` owned by UID `1000` (`node`). Images survive container replacement.

---

## 3. Release Sequence & Stop Conditions

### Step 1 — Pre-release Checklist *(Approver: Backend Owner + PM)*
- Confirm CI/local gates pass: `lint`, `typecheck`, `test`, `test:e2e`, `test:integration`, `build`.
- Confirm target environment hostname, TLS termination, and trusted proxy hop count (**blocker** until approved — see Section 5).
- **Stop if:** any check fails, secret is missing, or backup destination is unavailable.

### Step 2 — Consistent Backup (Quiesce Writes → DB + Media) *(Approver: Ops / Backend Owner)*
1. **Pause incoming write traffic** (maintenance mode / Nginx `503` on mutating endpoints) and wait/confirm all in-flight write requests and background jobs have completed.
2. Record the backup timestamp, source row counts, and migration history at this exact quiescent point:
```bash
BACKUP_TS=$(date -u +%Y%m%dT%H%M%SZ)

# Record source baseline counts & migration history
mysql -h <db-host> -u <backup-user> -p -e "
  SELECT migration_name, finished_at FROM <db-name>._prisma_migrations ORDER BY finished_at;
  SELECT 'categories' AS tbl, COUNT(*) AS cnt FROM <db-name>.categories
  UNION ALL SELECT 'products', COUNT(*) FROM <db-name>.products
  UNION ALL SELECT 'orders', COUNT(*) FROM <db-name>.orders
  UNION ALL SELECT 'product_images', COUNT(*) FROM <db-name>.product_images;
" > "baseline-${BACKUP_TS}.txt"

# 1. MySQL logical backup
mysqldump -h <db-host> -u <backup-user> -p \
  --single-transaction --routines --triggers \
  <db-name> > "backup-${BACKUP_TS}.sql"

# 2. Persistent media volume archive
tar -czf "uploads-${BACKUP_TS}.tar.gz" -C <uploads-host-path> .

# 3. Record SHA-256 checksums for the paired artifacts
sha256sum "backup-${BACKUP_TS}.sql" "uploads-${BACKUP_TS}.tar.gz" > "checksums-${BACKUP_TS}.sha256"
```
- **Expected:** non-empty `.sql`, `.tar.gz`, baseline, and `.sha256` files captured together while writes are paused.
- **Stop if:** writes are still active, any command exits non-zero, or any archive is `0` bytes.

### Step 3 — Isolated Restore Verification *(Approver: Backend Owner)*
1. Verify checksums first: `sha256sum -c "checksums-${BACKUP_TS}.sha256"`.
2. Restore DB and media into **separate isolated targets** (never overwrite production!):
```bash
# Restore DB into isolated target
mysql -h <verify-db-host> -u <verify-user> -p -e "CREATE DATABASE <verify-db-name>;"
mysql -h <verify-db-host> -u <verify-user> -p <verify-db-name> < "backup-${BACKUP_TS}.sql"

# Compare counts and migration history against baseline-${BACKUP_TS}.txt
mysql -h <verify-db-host> -u <verify-user> -p -e "
  SELECT migration_name, finished_at FROM <verify-db-name>._prisma_migrations ORDER BY finished_at;
  SELECT 'categories' AS tbl, COUNT(*) AS cnt FROM <verify-db-name>.categories
  UNION ALL SELECT 'products', COUNT(*) FROM <verify-db-name>.products
  UNION ALL SELECT 'orders', COUNT(*) FROM <verify-db-name>.orders
  UNION ALL SELECT 'product_images', COUNT(*) FROM <verify-db-name>.product_images;
"

# Extract media archive to isolated temp directory and verify WebP decodes cleanly
mkdir -p "<verify-media-dir>"
tar -xzf "uploads-${BACKUP_TS}.tar.gz" -C "<verify-media-dir>"
```
- **Expected:** checksums match, restored `_prisma_migrations` and row counts match `baseline-${BACKUP_TS}.txt` identically, and sample WebP files decode cleanly.
- **Stop if:** checksum fails, restore errors, or any count/migration diverges.

### Step 4 — Migration History & Schema Drift Check (Separate from Deploy) *(Approver: Backend Owner)*
1. **Migration history check** (verifies `_prisma_migrations` against `prisma/migrations/`):
```bash
docker run --rm --network <prod-network> \
  -e DATABASE_URL="mysql://<user>:<password>@<db-host>:3306/<db-name>" \
  <registry>/ja-tech-backend-migrate:<tag> npx prisma migrate status
```
2. **Schema drift check** (detects out-of-band DDL changes not tracked in `_prisma_migrations`; reads `DATABASE_URL` inside the container, exits `0` when clean, `2` when drift is detected, `1` on connection/CLI error):
```bash
docker run --rm --network <prod-network> \
  -e DATABASE_URL="mysql://<user>:<password>@<db-host>:3306/<db-name>" \
  <registry>/ja-tech-backend-migrate:<tag> \
  sh -c 'npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel ./prisma/schema.prisma --exit-code'
```
- **Expected:** `migrate status` lists only intended pending migrations (or up-to-date); `migrate diff --exit-code` exits `0` when comparing against the schema matching the **currently applied migration baseline** (before deploying new migrations, compare against the previous release's schema tag).
- **Stop if:** `migrate status` reports failed migrations OR `migrate diff --exit-code` exits non-zero (e.g. `2` = schema drift detected). Do **not** proceed to deploy.

### Step 5 — Run Database Migrations (Separate Job) *(Approver: Backend Owner + PM)*
```bash
docker run --rm --network <prod-network> \
  -e DATABASE_URL="mysql://<user>:<password>@<db-host>:3306/<db-name>" \
  <registry>/ja-tech-backend-migrate:<tag>
```
- **Expected:** `All migrations have been successfully applied.` or `No pending migrations to apply.`
- **Stop if:** migration fails. Do **not** start the new runtime image.

### Step 6 — Replace Runtime Container *(Approver: Ops / Backend Owner)*
- Deploy `<registry>/ja-tech-backend:<tag>` mounting the persistent `UPLOAD_DIR` volume.
- Verify container runs as UID `1000` (`node`).
- Validate reverse proxy config before reload: `nginx -t && nginx -s reload`.

### Step 7 — Post-release Smoke Tests *(Approver: QA / Backend Owner)*
1. **Liveness check:** `GET https://<domain>/api/v1/health` → `200`, `success: true`.
2. **DB smoke check:** `GET https://<domain>/api/v1/categories` → `200`, returns real MySQL catalog rows.
3. **Swagger:** `GET https://<domain>/api/docs` & `/api/docs-json` → `200` (if enabled in target env).
4. **Media:** `GET https://<domain>/media/<known-key>/thumb.webp` → `200`, `Content-Type: image/webp`.
5. **Upload limit:** valid image (≤ 5 MB) through proxy → `201`; oversized payload (> 6 MB) → `413` from Nginx.
6. **Auth cookies (HTTPS):** login / refresh / logout cookies carry `HttpOnly`, `Secure`, `SameSite=Lax`; refresh after logout returns `401`.
- **Stop / trigger rollback if:** liveness, DB smoke, or critical endpoint checks fail.

---

## 4. Rollback Procedures

### Case A — Schema Is Still Compatible (Image-Only Rollback)
1. Re-point the runtime service to `<previous-runtime-image-tag-or-digest>`.
2. Keep the mounted `UPLOAD_DIR` volume intact.
3. Reload proxy if changed and re-run Step 7 smoke tests.

### Case B — Schema Is Incompatible (Database + Media Restore) *(Requires PM + Backend Owner Approval)*
1. Stop API traffic (return `503` at Nginx or pause backend container).
2. Confirm exact `backup-<TS>.sql`, `uploads-<TS>.tar.gz`, `baseline-<TS>.txt`, and `checksums-<TS>.sha256` matching the previous release tag.
3. Run `sha256sum -c "checksums-<TS>.sha256"` and explicitly confirm the target database name before restoring.
4. Restore database from `backup-<TS>.sql` and verify `_prisma_migrations` and row counts match `baseline-<TS>.txt`.
5. Restore media volume from `uploads-<TS>.tar.gz` if media changed or is inconsistent.
6. Start `<previous-runtime-image-tag-or-digest>` and run Step 7 smoke tests before reopening traffic.

---

## 5. Pending Target-Environment Blockers & Separate Approvals
- **Rate limit behind single Nginx reverse proxy (verified locally):** With `TRUST_PROXY=1` (1-hop `client → Nginx → Backend`, default off/`false`), Nginx overwriting `X-Forwarded-For` with `$remote_addr`, and port `4000` reachable only by Nginx: two distinct Docker clients (`172.31.0.5` vs `172.31.0.6`) maintained independent buckets (`A` sent 11 `POST /api/v1/auth/login` with spoofed `X-Forwarded-For` → `10×400` + `1×429`; `B` received `400` on first request). If additional CDN/LB hops are added in production, re-verify proxy hop count before release.
- Final production domain names and TLS certificate automation (HTTPS required to verify `Secure` refresh/logout cookies).
- Whether Swagger UI (`/api/docs`) should remain enabled or restricted in production.
- Remote container registry push, GitHub Actions CI/CD deploy workflow, production migration, and production deploy (all require separate approval).
