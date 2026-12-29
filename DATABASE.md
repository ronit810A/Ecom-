# Ecom production database verification and recovery plan

## Phase 1 — Partially verified

Scope covers the existing Vercel frontend, Vercel backend and TiDB Cloud `ecom` database. The production results below were checked manually by the project owner and supplied for this report. No direct production queries were run for this update. Record the original observation time in UTC when available.

| Production check | Reported result |
| --- | --- |
| Engine | TiDB 8.5.3 Serverless |
| Tables / columns | 14 / 150 |
| Foreign keys / indexes | 19 / 51 |
| Transaction mode | Pessimistic |
| Foreign key checks | Enabled |
| Products / categories / brands | 55 / 7 / 17 |
| Users / orders / coupons | 3 / 0 / 0 |
| Negative-stock products / orphan order items | 0 / 0 |
| Dedicated application account | `ecom_app` exists |
| Reported grants | Global USAGE and SELECT, INSERT, UPDATE, DELETE on `ecom.*` |

The schema counts agree with the local baseline. Counts alone cannot establish column definitions, index order, uniqueness, constraint actions or migration parity. No global administrative or schema-changing privileges appear in the supplied grants. Schema-wide DML still permits changes to every table in scope. The actual Vercel principal remains unknown.

The earlier 57 products, seven missing prices, two orders, historical stock exception and broad local grants were local MySQL observations. Do not apply those findings or corrections to production. Zero production orders and coupons leave populated workflows untested. No production payment or redemption counts were supplied.

### Remaining verification, in priority order

1. **Runtime identity and connectivity.** Use existing backend deployment records and TiDB connection telemetry to match the active production workload to its authenticated account and database. Record match, mismatch or unknown only. A console login identifies the operator. A health response alone cannot prove the identity. If existing evidence cannot distinguish the workload, leave this open until an approved runtime check is possible. Keep DB_USER hidden.
2. **Schema and permissions.** Compare read-only metadata against the seven files under `backend/schema`. Cover primary and unique keys, column defaults, generated expressions, collations, foreign key actions and ordered index columns. Verify effective grants including active roles for the actual runtime identity. Document applied migrations. Never replay fresh-install scripts against `ecom`.
3. **Data integrity.** Use aggregate checks only. Check missing prices and stock, category and brand references, movement continuity and stock balances, address ownership, duplicate business keys, orphan references across all tables, order totals, coupon limits and restorations, payment ownership and refund reconciliation. Record empty populations separately. Avoid live write-based fixtures.
4. **Cloud performance and security.** Review existing TiDB statement summaries and Vercel metrics for latency, request volume, lock waits, slow query patterns and peak connections. Compare the ten-connection pool per backend instance with actual capacity. Redact query samples. Review TLS hostname verification in the deployed mysql2 version. The normal pool sets rejectUnauthorized but does not explicitly set verifyIdentity. Require workload evidence before proposing indexes.

Phase 1 closes when production evidence covers these checks or an owner explicitly accepts documented gaps. Concurrent checkout and rollback behavior under load cannot be certified by this read-only review. Keep commercial order placement and real payments disabled.

## Phase 2 — Backup and recovery plan only

### 1. Inventory existing protection without changing it

- In the existing TiDB Cloud instance, open Backup. Record the exact plan, MySQL compatibility, backup schedule and time zone, retention, recent success and failure times, oldest and newest usable recovery points, expiry and available restore targets. Record whether backups include other schemas. Do not click Restore or change settings.
- Check who may inspect, restore or delete backups, who receives failure alerts and who approves recovery. Assign a primary operator and a second reviewer. Keep keys, raw logs and personal data outside the audit report.
- Identify independent recovery sources for product and brand images, Vercel configuration, secret references and the matching application revision. A database snapshot cannot recover files stored elsewhere.

### 2. Establish achievable recovery objectives

TiDB documents daily automatic snapshots for Starter and Essential. Free MySQL Starter has one day of retention. Paid Starter and Essential allow 1–30 days. Starter lacks point-in-time recovery. Essential lists it as a preview feature. Manual snapshots are unavailable on Starter and on Essential at version 8.5.3 or earlier. Confirm the actual plan before relying on any feature.

Record the maximum acceptable data loss (RPO) and downtime (RTO) with the operator. Compare RPO with the age of the newest usable recovery point. Daily snapshots alone can leave roughly a day of exposure, longer after a failure. Escalate missed backups, approaching expiry or an RPO breach. Do not claim a measured RTO until a recovery exercise succeeds.

### 3. Rehearse without creating a database

Run a tabletop exercise for accidental catalog deletion, data corruption and loss of connectivity. Use metadata only. Pick a hypothetical incident time, identify the last clean recovery point before it, calculate potential loss, check expiry, locate the application revision and list the writes that would require reconciliation. Record decisions, response times and gaps. Repeat after major changes and quarterly as a proposed cadence.

TiDB documents managed snapshot recovery to a **new instance**. That conflicts with the current single-database constraint. Do not start a restore, overwrite live tables or create a temporary database. A tabletop exercise verifies decision-making only. If an in-place recovery method is required, obtain written confirmation of a supported option from TiDB before relying on it.

### 4. Incident decision and validation

1. Record the UTC incident window, affected components and last known good state. Preserve evidence and escalate to the operator. Request separate approval for containment actions affecting production.
2. Distinguish an application or connectivity problem from data loss. A code rollback does not restore database contents. Preserve the current state and avoid blind SQL imports or migration replays.
3. Identify a clean recovery point and account for valid later changes. If no approved destination or method exists, stop and escalate to TiDB support. Any restore, data repair, credential rotation or connection change requires a separate decision.
4. After any separately authorized recovery, compare schema, aggregate counts and relationships with the chosen recovery timestamp. Reconcile stock, orders, coupons and payments. Check images, effective permissions and session revocation, since old backups can reintroduce expired business state or previously revoked sessions. Confirm checkout and payment restrictions remain active. Require operator sign-off before resuming affected writes.

Phase 2 planning is complete. Evidence of actual backup health, approved objectives, rehearsal results and tested recoverability remains outstanding. No backup, export or restore was executed.

References: [TiDB Cloud backup and restore](https://docs.pingcap.com/tidbcloud/backup-and-restore-serverless/), [TiDB statement summaries](https://docs.pingcap.com/tidb/stable/statement-summary-tables/), [TiDB pessimistic transactions](https://docs.pingcap.com/tidb/stable/pessimistic-transaction/).
