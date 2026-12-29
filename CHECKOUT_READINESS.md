# Ecom checkout implementation report and launch checklist

## COD release update (29 December 2026)

The owner approved production COD. Both existing Vercel projects were deployed directly from a release copy. The backend reported database readiness and X-Live-COD true. The storefront served the COD bundle and unauthenticated order history returned 401. No production order was placed. Production online payments remain disabled. COD collection and remittance require separate operational reconciliation. Existing USD pricing and shipping rules remain in effect.

Production requires ENABLE_LIVE_COD=true on the backend and explicit customer COD submission. Turning the flag off and redeploying also stops live admin status updates. The local regression suite covers placement, replay, cancellation and stock restoration with simulated production settings on isolated data. The release changes have not been pushed to the main branch. A later Git deployment could overwrite them.

## Historical pre-launch assessment

**Decision — hold commercial launch.** The existing React and Express checkout passed local regression checks. Public order submission, live fulfillment and real payments remain disabled in the reviewed code. No deployment, database migration, new database, commit or push was performed. No live runtime or browser session was tested.

## Implementation and audit

| Area | Evidence and changes |
| --- | --- |
| Placement | Reviewed backend/routes/checkout.js and backend/mockProvider.js including the existing uncommitted gates. The standard backend requires loopback client, host, origin and DB host, development/test mode, explicit test enablement and no Vercel flag. Inserts explicitly set is_test. The mock additionally requires test payment flags and USD. Its process-local signature key and simulated events are unsuitable for live processing. |
| Atomicity | The active customer lock, request lookup, fresh quote, order, inventory movements, lines, coupon and optional mock attempt use one transaction and connection. Updated request-key and address reads to use current locking reads during mutations. Updated backend/inventory.js to discard the connection if rollback fails and preserve the original error. A failed commit response can still leave the outcome unknown. |
| Stock | Duplicate product lines merge before pricing. Sorted product IDs, locking reads, conditional stock updates and movement records protect deductions. Cancellation locks the order, checks pending movements against quantities and restores against current stock. Order lines now use a locking read. Shipping clears pending references without restocking. Legacy orders with no movements skip restoration and need reconciliation before launch. |
| Coupons | Server checks dates, revision, minimum, caps and customer/global usage under a coupon lock. Redemption and reversal share the order transaction. Updated backend/routes/coupons.js to confirm a missing snapshot redemption with a current read before skipping restoration. Lock waits or deadlocks can still abort a request. |
| Duplicate orders | The customer and request key have a unique constraint. An identical replay returns the existing ID. Changed content under the same key returns 409. The key is per customer and quote version in session storage. Different tabs, devices or changed quotes can create different keys. This does not prevent every duplicate purchase. |
| Recovery | Updated src/Pages/checkout.jsx to stop before submission when key storage fails, validate the returned ID, preserve retry keys on uncertainty and link to /account for history. Storage cleanup failure after success no longer presents a failed submission. The browser never automatically resubmits. The server retries placement once with the same key only on ER_LOCK_DEADLOCK. Connection loss and ambiguous commit failures do not trigger this retry. Existing layout, routes and CSS retained. |
| Accounts and admin | Customer lists and detail queries filter by authenticated owner. /account displays history and /orders/:id displays snapshots. Admin routes require admin authorization and support pagination, filters and detail. Status moves from Pending through Confirmed, Processing, Shipped and Delivered. Cancellation is allowed through Processing. Admin status writes require test mode and a test order. Delivery does not record COD collection. |
| Addresses | Both IDs must belong to the customer. Required fields, lengths, phone digit count and postal syntax are checked. Added single-line checks and revalidation of stored addresses at quote and placement. Invalid legacy entries need editing. No data was rewritten. Free-text country, region and postal combinations cannot establish deliverability. |
| Money | Prices come from the database. The server uses integer cents, caps discounts at subtotal and rounds shipping half up. United Kingdom is free by case-insensitive full name. Other countries cost 5% after discounts. A 200.00 subtotal less 20.00 incurs 9.00 shipping and totals 189.00 outside the UK. Tax defaults to zero. Cart estimates use JS numbers. The UI shows $, mock payments use USD and orders lack a currency column. No exchange or tax calculation is implemented. |
| TLS | Enabled hostname verification alongside certificate validation in backend/config/db.js when TLS is active. Production enables TLS. Verify the production endpoint and trust chain before rollout. |

## Verification scope

Local MySQL 26.10.0 used session temporary tables or randomly prefixed InnoDB fixtures with cleanup. Only schema definitions were needed from local application tables. Tests ran with DB_HOST pinned to 127.0.0.1 and NODE_ENV=test. Never target the cloud database with these fixture commands.

| Check | Result |
| --- | --- |
| Backend directory, node --test --test-concurrency=1 tests/*.test.js | 9 passed, 0 skipped. Includes authorization, local-only order checks, inventory races, duplicate submission, overlapping cancellations, coupon limits, rollback, history, admin transitions, reporting, simulated payments and refunds. Two ER_NO_DEFAULT_FOR_FIELD logs are intentional insert failures. |
| backend/tests/orders.test.js additions | Invalid address fields, changed address after quote and Vercel placement refusal passed. |
| Root, node --test tests/products.test.js | 5 passed covering product and cart behavior. React recovery states were reviewed in source only. |
| Root, npm run build, npm run lint, git diff --check | All exited 0. Git reported Windows line-ending warnings. |

DATABASE.md records owner-reported TiDB Cloud ecom 8.5.3, pessimistic transactions and enabled foreign keys. These were not independently queried. [TiDB pessimistic transactions](https://docs.pingcap.com/tidb/stable/pessimistic-transaction/) distinguish current locking reads from snapshot reads. This matters after waiting for another checkout. Local MySQL results cannot certify TiDB query plans, aggregate locking reads, constraints, latency or conflict behavior. The local TLS change supersedes the earlier source observation in DATABASE.md only after deployment.

## Supervised production readiness checklist

All open items require evidence or explicit owner disposition before enabling commercial COD.

- [ ] **Database owner** Verify the deployed account, least privilege, TLS hostname, session transaction mode, foreign key enforcement, unique request and movement keys, decimal precision, JSON handling and schema parity against backend/schema. Use read-only metadata and aggregate integrity checks on ecom. Verify backup restoration separately.
- [ ] **Engineering** On an approved isolated TiDB environment, repeat concurrent same-key requests, last-unit contention, coupon exhaustion, cancellation versus placement, address edits, lock timeouts, rollback and lost commit responses. Check aggregate FOR UPDATE behavior, affected rows, insert IDs, generated defaults and order reconciliation. Measure pool use across Vercel instances and request timeouts.
- [ ] **Commerce** Approve supported destinations, normalized country codes, postal and phone rules, serviceability, COD limits, shipping rates, discounts, tax, zero-value orders and returns. Persist explicit currency and approved charge components on orders. Verify cart, checkout, receipt and admin totals against boundary examples.
- [ ] **Operations** Define address confirmation, fulfillment handoff, delivery evidence, refused deliveries, return-to-origin stock handling, collection amounts, remittance matching, refunds and discrepancy review. Record authorized actors and timestamps. Reconcile legacy movements before manual corrections.
- [ ] **Security** Verify exact Vercel origins, cookie and CSRF configuration, session expiry, admin MFA and access reviews, distributed abuse limits, secret separation, PII retention and redacted logs. Ensure production cannot use test credentials or mock events.
- [ ] **QA** Exercise the existing UI under supervision for blocked storage, offline submission, lost response, page refresh, multiple tabs, history recovery and admin permissions. Confirm no duplicate charge or stock change on retry. Define a durable checkout intent if cross-tab deduplication is required.
- [ ] **Release owner** Require explicit approval for a separate default-off COD release path with an emergency stop, named operators, monitored pilot, alerts and rollback rehearsal. Keep real payments separately disabled. On rollback stop new submissions, retain order records and reconcile uncertain outcomes before retrying. Do not repurpose test flags for production.
