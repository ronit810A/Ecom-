# Local test payments in USD

After the checkout, inventory and coupon migrations, apply `backend/schema/payments.sql` followed by `backend/schema/payment_management.sql` to the local MySQL database before starting the server. The second script adds two InnoDB tables. It imports a single opening entry for any verified legacy refund without ledger entries, using the historical half or full amount. The original administrator and individual historical installments cannot be reconstructed. Existing attempts and orders, including Cash on Delivery, stay unchanged. The migration can be rerun with the application stopped.

For local simulation, set the following in backend/.env without replacing other settings and restart the backend.

    NODE_ENV=development
    ENABLE_TEST_ORDERS=true
    ENABLE_TEST_PAYMENTS=true
    PAYMENT_PROVIDER=mock
    PAYMENT_MODE=test
    PAYMENT_CURRENCY=USD

Both enable flags default to off. Only loopback is supported. Keep this server off public proxies. No external provider, merchant account, banking fields, keys or network payments are used. The mock adapter is the only registered provider. Razorpay USD sandbox availability was not established for this project.

## Exercise the flow

Select online payment during checkout. In another local browser profile, sign in as admin, open Orders, select that order and choose a test result. Refresh payment in the customer's order details to see the new state. Leaving the result pending simulates delay. Choose Failed to allow a customer retry. A refunded payment remains associated with its order. Cancel an eligible refunded order separately to return stock. Fulfilled orders never release stock on refund.

## Transaction boundaries

POST /api/orders with method online creates the order and first attempt together. COD remains the default. Quote totals are recomputed under the existing account, coupon and product locks. Tax stays at the existing zero default. A zero balance uses COD. Order replay uses the original checkout key. A retry locks the account, order and latest attempt, uses a new UUID and retains the original amounts, stock deduction and redemption.

The immutable deadline is order creation plus 15 minutes. Pending and Processing may become Paid, Failed, Cancelled or Expired. Failed attempts can be superseded by a retry or closed on cancellation or expiry. Payment success records verified_at once and the unique generated order key survives a full simulated refund. Only an eligible paid order may advance through manual fulfillment. A notification never fulfills or reopens an order. Cancellation and expiry release stock and coupon usage atomically.

## Refunds

Open an online order in admin Orders. Expand Test refunds, enter a positive USD value such as 2.35 and a reason, then choose Simulate refund. Repeat for additional installments. Test Refunded returns the entire remaining balance. History shows the administrator, amount, reason, time and result. A partial refund keeps the order payment summary Paid. A full refund sets it to Refunded. Neither changes stock or coupon use. A separate eligible cancellation restores both once. Shipped and delivered orders retain their inventory history.

Authenticated local administrators can GET or POST `/api/admin/payments/:id/refunds`. Send a CSRF token and a JSON object with amount (a two-place decimal string), reason (1–255 characters) and key (a new lowercase UUID). Save and reuse the same key and payload for a transport retry. An identical request returns the original refund ID. Changing the administrator, amount or reason with that key returns a conflict. Check history before resubmitting after a page reload.

The server locks the order and latest verified attempt before summing locked ledger entries. It uses integer cents and MySQL DECIMAL. Entries in payment_refunds carry a refund ID, payment ID, order ID, amount, reason, status, administrator ID, request key and creation and completion times. Successful refunds and status changes commit together. The mock completes synchronously. Rejected requests create no financial entries. The original Partially Refunded simulation still represents one half-payment rounded down. It cannot add a second installment by replay. System notifications and imported entries can have a null administrator.

## Reconciliation

The local server reconciles overdue reservations at startup and every minute in batches of 100 while enabled. Settlement also checks the deadline under lock. Keep local payments enabled until pending orders are closed. If interrupted, restart with the same test settings. Pending attempts persist and an admin can reissue an outcome. The in-memory signature key rotates on restart, so old signed envelopes must be regenerated. No network operation runs under transaction locks.

## API

- GET /api/orders/:id/payments and GET /api/payments/:id return customer-owned records.
- POST /api/payments/verify reads the committed result by numeric id. Browser submissions cannot establish payment.
- POST /api/payments/:id/retry accepts a UUID key. POST /api/payments/:id/cancel accepts an empty object.
- GET /api/admin/payments supports order and before filters with up to 100 results. GET /api/admin/payments/:id and /summary return details and aggregate test attempts. Attempt sums are not revenue.
- POST /api/admin/payments/:id/simulate accepts a status. The server generates the signed event from stored references. POST /api/payments/webhook verifies X-Mock-Signature as HMAC-SHA256 over raw JSON bytes using a constant-time comparison. Both paths apply identical reference, currency, amount, latest-attempt and state checks. Duplicate outcomes are idempotent and stale updates cannot reverse settlement.

Delayed signed results can settle a current reservation before its deadline. Refresh payment, reload the order or use the read-only verification endpoint after a missed browser callback. Success arriving after the deadline expires the open reservation. Signed stale, conflicting, unknown and mismatched results are recorded in payment_reviews for investigation. Invalid signatures are rejected before processing. Review discrepancies under Sales Reports → Payments in test mode or GET `/api/admin/payments/reviews` with an optional before ID. Review history spans all dates, newest first, 100 records per page. It has no automatic resolution or fulfillment action.

## Analytics and CSV

Select Payments in Sales Reports. The table groups payment method and current status for orders created within the selected IST dates. Each online attempt counts separately, including retries. Orders without an attempt use their order payment status. Pending includes Processing. Verified test value includes fully refunded payments. Net simulated value subtracts all successful installments for those orders, including refunds issued later. Summary totals cover the selected period and mode. Search filters the displayed and exported rows. Export CSV includes USD, dates and order mode. The API paths are GET `/api/admin/analytics/payments` and GET `/api/admin/reports/export?report=payments`. Real mode excludes test orders. Test mode always reports zero actual paid revenue.

## Verification

Run from the repository root with the migrated local database and dependencies installed. The integration suites use connection-local temporary tables or uniquely prefixed empty copies, and remove them after testing. The Chrome suite uses a disposable profile, the built storefront and a local server on a random port.

```powershell
npm.cmd --prefix backend test
node --test tests/products.test.js
npm.cmd run lint
npm.cmd run build
$env:CHECKOUT_BROWSER = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node --test backend/tests/orders.test.js
git diff --check
```

The browser test checks 320, 375, 425, 768 and 1366 px layouts and reads the file downloaded by Export CSV. The order and coupon rollback tests deliberately trigger ER_NO_DEFAULT_FOR_FIELD in isolated tables.

## Limits

Production placement and real payment processing remain disabled. Never deploy the simulator publicly. There is no gateway polling, bank settlement, asynchronous refund processing or external webhook delivery. External Razorpay sandbox integration and verification are deferred. No merchant account or credentials are required.
