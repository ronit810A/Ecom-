# Admin reporting definitions

All reporting endpoints require an active administrator session. The dashboard and Sales Reports use real orders by default. Test mode selects only test orders. It never counts their payment or delivery states as actual revenue or paid units. The operational Orders screen and its legacy rolling summary continue to include both kinds of order, with test orders labelled in the list.

## Dates and comparisons

Times use India Standard Time (Asia/Kolkata, UTC+05:30), matching the store database and its registration dates. The report connection sets its own time zone and restores it before returning to the pool. Calendar dates include both selected days, using midnight at the start and an exclusive midnight after the end. The default is 30 days through today. The current day is incomplete until midnight.

Orders use placement dates and current recorded statuses. A cancellation or payment update changes the report for the original order date. Registration, stock movement and redemption reports use their respective event dates. Current stock, catalog counts, account status, and coupon configuration are shared snapshots as of the request. Search narrows table rows and exports. Summary figures and contribution denominators continue to cover the entire selected period and mode.

Growth is 100 times (current minus previous) divided by previous, rounded to two decimal places. The comparison window is the immediately preceding equal number of calendar days. A zero baseline gives N/A. For calendar month or year comparisons choose a custom range spanning both periods and group by month or year. Boundary buckets only contain selected days. Empty dates are zero-filled.

## Money and units

USD amounts use stored order and line snapshots and SQL DECIMAL aggregation. Product list prices, current catalog prices, and static sold counts are never substituted.

| Measure | Definition |
| --- | --- |
| Orders and status shares | All orders placed in the selected mode and period, including cancellations. Share is the status count divided by all placements. |
| Gross order value | Sum of saved grand totals for all placements including cancellations. |
| Cancelled value | Sum of grand totals whose current status is Cancelled. |
| Order value | Sum of non-cancelled grand totals. Includes unpaid and refunded placements. |
| Gross merchandise | Non-cancelled subtotals after product sale prices, before order coupons, shipping and taxes. |
| Coupon discounts | Saved order discounts on non-cancelled orders. |
| Net merchandise | Gross merchandise less coupon discounts. |
| Shipping and tax | Separate sums of saved shipping and tax on non-cancelled orders. |
| Paid revenue / paid spending | Full grand totals including shipping and tax, only for real, non-cancelled orders recorded as Paid. Delivery does not imply payment. This is recorded order revenue, not verified bank settlement or profit. |
| Unpaid value | Non-cancelled totals recorded as Unpaid. |
| Refunded orders | Non-cancelled orders flagged Refunded. These contribute no paid revenue. There is no refund amount ledger, so no refund amount or partial refund is inferred. |
| Average order value | Non-cancelled order value divided by non-cancelled count, or zero for an empty period. |
| Units ordered and merchandise sales | Non-cancelled order-item quantities and line totals before order-level coupons. No coupon allocation across products is assumed. |
| Units sold (paid units) | Ordered units on qualifying real paid orders only. |
| Buyers and repeat buyers | Registered customer accounts with one or more, or two or more, non-cancelled orders in the window. Administrators are excluded. |

Products are grouped by the retained ID, snapshot name and image. Changed names or images can produce separate rows. Deleted products have no current ID or stock and matching snapshots may be grouped together. Categories and brands were not snapshotted. Current assignments are used, with separate deleted and unassigned labels. Contribution is a share of all non-cancelled line value.

Stock thresholds are zero, one through five, and six or more. Unknown quantities are listed separately. Deductions and restorations use movement timestamps and the linked order mode. Manual edits are shown in both modes as shared inventory activity. Manual net change excludes unknown prior quantities. Activity is limited to recorded events. Cancellation activity uses actual stock restoration timestamps.

Coupon configuration counts reflect current effective statuses and global usage. Coupon performance groups saved redemption codes by coupon ID and counts recorded redemptions in the selected period. Restored uses have a restoration timestamp. Effective uses, discounts and associated order value exclude restored and cancelled uses. A restoration updates the original redemption period.

## Query options and exports

GET /api/admin/analytics/{report} accepts period (today, yesterday, 7d, 30d, 90d, month, lastMonth, year, custom), mode (real or test) and bucket (day, month or year). Custom dates require start and end as YYYY-MM-DD with a maximum of 1,096 days. The overview includes recent orders, charts and current counts. Activity also has a separate notification feed.

Table reports support page and limit (up to 100), an allowlisted column sort and direction (asc or desc). Search is available for orders, products, categories, brands, customers, inventory and coupons. Sales and revenue use chronological buckets by default.

GET /api/admin/reports/export accepts the same filters plus report, without pagination. Exports include all matching rows up to 5,000 rows and 4 MiB. Larger results are rejected. CSV data includes the period, mode and currency. Customer names and product image paths are omitted. Quotes are doubled and spreadsheet formula prefixes are neutralized.
