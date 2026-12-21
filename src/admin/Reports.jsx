import { useState } from "react";
import {
  FiCalendar,
  FiChevronDown,
  FiDownload,
  FiRefreshCw,
} from "react-icons/fi";
import { base } from "../hooks/auth";
import { useAnalytics } from "../hooks/useAnalytics";
import { useRemote } from "../hooks/useOrders";
import { resolveProductImage } from "../data/product";
import { Details } from "../Component/Orders";
import { Badge, Panel, Thumb } from "./ui";
import { money } from "./sample";

const periods = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  month: "This month",
  lastMonth: "Last month",
  year: "This year",
  custom: "Custom dates",
};
const titles = {
  sales: "Sales overview",
  revenue: "Revenue",
  payments: "Payments",
  orders: "Orders",
  products: "Product performance",
  categories: "Category performance",
  brands: "Brand performance",
  customers: "Customers",
  inventory: "Inventory",
  coupons: "Coupon performance",
};
const notes = {
  payments: "Grouped by method and current status for orders placed in the period. Pending includes processing. Test payments contribute $0.00 to actual revenue.",
  sales: "Order counts include cancellations. Order value excludes them.",
  revenue:
    "Compare daily, monthly or yearly USD totals using the grouping selector. Revenue is based on recorded payment status.",
  orders:
    "All placed orders, including cancellations. Select an order number to see its details.",
  products:
    "Non-cancelled lines by product and snapshot. Paid units require a real paid order. Stock is current.",
  categories:
    "Current category assignments. Merchandise shares use all non-cancelled lines before coupons. Historical categories were not recorded.",
  brands:
    "Current brand assignments. Merchandise shares use all non-cancelled lines before coupons. Historical brands were not recorded.",
  customers:
    "Current accounts and period registrations. Buyers have non-cancelled orders. Repeat buyers have at least two. Paid spending excludes test orders.",
  inventory:
    "Current stock alongside period movements. Manual edits are shared across modes. Net manual units exclude changes from unknown quantities.",
  coupons:
    "Current coupon statuses include all usage. Period rows use redemption dates and saved codes. Discounts and order value exclude cancelled and restored uses.",
};
const usd = new Set([
  "paidTestValue",
  "simulatedRefunds",
  "netSimulated",
  "average",
  "grossOrderValue",
  "paidRevenue",
  "orderValue",
  "gross",
  "discounts",
  "net",
  "shipping",
  "tax",
  "unpaid",
  "cancelled",
  "sales",
  "total",
  "subtotal",
  "discount",
]);
const summaryLabels = {
  customerCount: "Customers now",
  activeCustomers: "Active now",
  inactiveCustomers: "Inactive now",
  newCustomers: "New in period",
  average: "Average order",
  units: "Units now",
  productCount: "Products now",
  couponCount: "Coupons now",
  adjustments: "Manual edits",
  manualNet: "Manual net units",
  restored: "Restored",
};
const format = (k, value) =>
  value == null ? "N/A" : usd.has(k) ? money(value) : value;
export function Filters({ filters, onChange }) {
  const [custom, setCustom] = useState(false);
  const select = (key) => (e) =>
    onChange({ ...filters, [key]: e.target.value });
  return (
    <div className="d-flex gap-2 flex-wrap align-items-center">
      <label className="date-picker">
        <FiCalendar />
        {periods[custom ? "custom" : filters.period]}
        <FiChevronDown />
        <select
          aria-label="Reporting period"
          value={custom ? "custom" : filters.period}
          onChange={(e) => {
            const period = e.target.value;
            setCustom(period === "custom");
            if (period !== "custom")
              onChange({
                period,
                mode: filters.mode,
                bucket: period === "year" ? "month" : "day",
              });
          }}
        >
          {Object.entries(periods).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <select
        aria-label="Order mode"
        className="mw-100"
        value={filters.mode}
        onChange={select("mode")}
      >
        <option value="real">Real orders only</option>
        <option value="test">Test orders only</option>
      </select>
      <select
        aria-label="Group sales"
        value={filters.bucket}
        onChange={select("bucket")}
      >
        <option value="day">Daily</option>
        <option value="month">Monthly</option>
        <option value="year">Yearly</option>
      </select>
      <button
        onClick={() => window.dispatchEvent(new Event("reports-refresh"))}
      >
        <FiRefreshCw /> Refresh
      </button>
      {(custom || filters.period === "custom") && (
        <form
          className="d-flex flex-wrap align-items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const dates = Object.fromEntries(new FormData(e.currentTarget));
            onChange({ ...filters, period: "custom", ...dates });
            setCustom(false);
          }}
        >
          <label>
            From
            <input
              required
              type="date"
              name="start"
              className="form-control"
              defaultValue={filters.start}
            />
          </label>
          <label>
            Through
            <input
              required
              type="date"
              name="end"
              className="form-control"
              defaultValue={filters.end}
            />
          </label>
          <button className="primary">Apply dates</button>
        </form>
      )}
    </div>
  );
}

async function download(type, params) {
  const res = await fetch(
    base + "/admin/reports/export?report=" + type + "&" + params,
    { credentials: "include", signal: AbortSignal.timeout(30000) },
  );
  if (!res.ok || !res.headers.get("content-type")?.startsWith("text/csv")) {
    throw Error(
      (await res.json().catch(() => null))?.message ||
        "Unable to download report.",
    );
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download =
    res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ||
    type + "-" + params.get("mode") + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function PaymentReviews() {
  const [open, setOpen] = useState(false);
  const [before, setBefore] = useState("");
  const { data, error } = useRemote(open ? "/admin/payments/reviews" + before : null);
  return (
    <details className="mb-2" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Payment discrepancies · all dates</summary>
      {error && <p role="alert">{error}</p>}
      {data?.length === 0 && <p>No discrepancies found.</p>}
      {data?.map((entry) => (
        <p key={entry.id}>
          {new Date(entry.created_at).toLocaleString()} · Order #{entry.order_id ?? "unknown"} ·
          Payment #{entry.payment_id ?? "unknown"} · {entry.event_status} · {entry.reason}
        </p>
      ))}
      {before && <button onClick={() => setBefore("")}>Latest</button>}
      {data?.length === 100 && <button onClick={() => setBefore("?before=" + data.at(-1).id)}>Older</button>}
    </details>
  );
}

export function Reports({ filters, type, setType }) {
  return (
    <Panel title="Reports">
      <select
        className="mw-100 mb-2"
        aria-label="Report"
        value={type}
        onChange={(e) => setType(e.target.value)}
      >
        {Object.entries(titles).map(([key, label]) => (
          <option value={key} key={key}>
            {label}
          </option>
        ))}
      </select>
      <p>{notes[type]}</p>
      {type === "payments" && new URLSearchParams(filters).get("mode") === "test" && <PaymentReviews />}
      <ReportTable key={type + filters} type={type} filters={filters} />
    </Panel>
  );
}
function ReportTable({ type, filters }) {
  const [query, setQuery] = useState({ page: 1 });
  const [id, setId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const params = new URLSearchParams(filters);
  for (const key of ["sort", "direction", "search"])
    if (query[key]) params.set(key, query[key]);
  const { data, error, reload } = useAnalytics(
    id ? null : type + "?" + params + "&page=" + query.page,
    query.search ? 220 : 0,
  );
  const change = (key, value) => {
    setQuery({ ...query, [key]: value, page: 1 });
    setFailure("");
  };
  if (id) return <Details id={id} admin back={() => setId(null)} />;
  function cell(row, key) {
    if (key === "order_number")
      return (
        <button className="text-action" onClick={() => setId(row.id)}>
          {row.order_number}
        </button>
      );
    if (key === "image")
      return row.image ? (
        <Thumb item={{ image: resolveProductImage(row.image) }} />
      ) : (
        "N/A"
      );
    if (key === "status" || key === "stockState")
      return <Badge>{row[key]}</Badge>;
    return format(key, row[key]);
  }
  return (
    <>
      <div className="d-flex flex-wrap gap-2 my-3">
        {!["sales", "revenue"].includes(type) && (
          <input
            type="search"
            className="form-control w-auto mw-100"
            placeholder="Search report"
            aria-label="Search report"
            maxLength={100}
            value={query.search || ""}
            onChange={(e) => change("search", e.target.value)}
          />
        )}
        {data && (
          <>
            <select
              className="mw-100"
              aria-label="Sort by"
              value={data.sort}
              onChange={(e) => change("sort", e.target.value)}
            >
              {Object.entries(data.columns)
                .filter(([key]) => key !== "image")
                .map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
            </select>
            <button
              onClick={() =>
                change("direction", data.direction === "asc" ? "desc" : "asc")
              }
            >
              {data.direction === "asc" ? "Ascending" : "Descending"}
            </button>
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setFailure("");
                try {
                  await download(type, params);
                } catch (err) {
                  setFailure(err.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <FiDownload />
              {busy ? "Exporting..." : "Export CSV"}
            </button>
          </>
        )}
      </div>
      {failure && <p role="alert">{failure}</p>}
      {error ? (
        <p role="alert">
          {error} <button onClick={reload}>Retry</button>
        </p>
      ) : !data ? (
        <p role="status">Loading report...</p>
      ) : (
        <>
          {!!Object.keys(data.summary).length && (
            <div className="d-flex gap-3 flex-wrap mb-3">
              {Object.entries(data.summary).map(([key, value]) => (
                <div key={key}>
                  <small className="text-capitalize">
                    {summaryLabels[key] || key.replace(/([A-Z])/g, " $1")}
                  </small>
                  <br />
                  <b>{format(key, value)}</b>
                </div>
              ))}
            </div>
          )}
          {!data.rows.length ? (
            <p className="empty">No matching records.</p>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    {Object.entries(data.columns).map(([key, label]) => (
                      <th key={key}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row, i) => (
                    <tr key={i}>
                      {Object.keys(data.columns).map((key) => (
                        <td key={key}>{cell(row, key)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="pager mt-2">
            <span>{data.total} rows</span>
            <div className="flex-wrap">
              <button
                disabled={query.page <= 1}
                onClick={() => setQuery({ ...query, page: query.page - 1 })}
              >
                Previous
              </button>
              {query.page} / {Math.max(1, Math.ceil(data.total / 10))}
              <button
                disabled={query.page * 10 >= data.total}
                onClick={() => setQuery({ ...query, page: query.page + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
