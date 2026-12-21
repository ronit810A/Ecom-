import { useId, useState } from "react";
import { money } from "./sample";
import { FiBox, FiDollarSign, FiShoppingBag, FiUsers } from "react-icons/fi";
import { Panel } from "./ui";

const colors = ["#316df5", "#8059ec", "#0cb68b", "#fb9842"];

function curve(values, width, height, max) {
  const step = width / (values.length - 1);
  const y = (n) => height - (n / max) * height;
  return values.reduce((path, v, i) => {
    const x = i * step;
    const mid = x - step / 2;
    return i
      ? path +
          " C" +
          mid +
          "," +
          y(values[i - 1]) +
          " " +
          mid +
          "," +
          y(v) +
          " " +
          x +
          "," +
          y(v)
      : "M0," + y(v);
  }, "");
}

function Trace({ values, width, height, max, color, dashed }) {
  const id = useId();
  const path = curve(values, width, height, max);
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={color} stopOpacity=".22" />
          <stop offset="100%" stopColor={color} stopOpacity=".01" />
        </linearGradient>
      </defs>
      {!dashed && (
        <path
          d={path + " L" + width + "," + height + " L0," + height + " Z"}
          fill={"url(#" + id + ")"}
        />
      )}
      <path
        d={path}
        stroke={color}
        fill="none"
        strokeWidth={dashed ? 2 : width > 100 ? 3 : 2}
        strokeDasharray={dashed ? "6 6" : undefined}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </>
  );
}

const growth = (value) =>
  value == null ? "N/A" : (value > 0 ? "+" : "") + value + "%";
export function Metrics({ data }) {
  const test = data.range.mode === "test";
  const cards = [
    ["Total Products", data.stock.productCount, FiBox, "Current catalog"],
    [
      test ? "Test orders" : "Total Orders",
      data.current.orderCount,
      FiShoppingBag,
      growth(data.growth.orderCount) + " vs prior period",
    ],
    [
      "Total Customers",
      data.customers.customerCount,
      FiUsers,
      "Registered now",
    ],
    [
      "Paid revenue",
      money(data.current.paidRevenue),
      FiDollarSign,
      test
        ? "Test orders excluded"
        : growth(data.growth.paidRevenue) + " vs prior period",
    ],
  ];
  return (
    <div className="metrics">
      {cards.map(([label, value, Icon, note], i) => (
        <div
          className="panel metric text-break"
          key={label}
          style={{ "--tone": colors[i] }}
        >
          <div className="metric-title">
            <span className="tile">
              <Icon />
            </span>
            {label}
          </div>
          <strong>{value}</strong>
          <small>{note}</small>
        </div>
      ))}
    </div>
  );
}
export function Sales({ data }) {
  const [count, setCount] = useState(false);
  const [cursor, setCursor] = useState(null);
  const points = data.series;
  const index = Math.min(cursor ?? points.length - 1, points.length - 1);
  const point = points[index];
  const values = points.map((x) => Number(count ? x.orderCount : x.orderValue));
  const revenue = points.map((x) => Number(x.paidRevenue));
  const max = Math.max(1, ...values, ...(count ? [] : revenue));
  const ticks = [
    ...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]),
  ];
  const compact = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const line = (arr) => (arr.length === 1 ? [arr[0], arr[0]] : arr);
  return (
    <Panel
      title="Sales Overview"
      className="sales"
      action={
        <button onClick={() => setCount(!count)}>
          {count ? "Show USD" : "Order count"}
        </button>
      }
    >
      <div className="legend flex-wrap">
        {count ? (
          <span>Orders</span>
        ) : (
          <>
            <span>Order value</span>
            <span>Paid revenue</span>
          </>
        )}
      </div>
      {!data.current.orderCount ? (
        <p className="empty">No orders in this period.</p>
      ) : (
        <>
          <div className="plot">
            {[0, 0.5, 1].map((n) => (
              <div
                className="gridline"
                style={{ bottom: n * 100 + "%" }}
                key={n}
              >
                <span>{compact.format(n * max)}</span>
              </div>
            ))}
            <svg
              viewBox="0 0 500 200"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <Trace
                values={line(values)}
                width={500}
                height={200}
                max={max}
                color={colors[0]}
              />
              {!count && (
                <Trace
                  values={line(revenue)}
                  width={500}
                  height={200}
                  max={max}
                  dashed
                  color={colors[1]}
                />
              )}
            </svg>
            <div
              className="guide"
              style={{
                left:
                  (points.length > 1
                    ? (index / (points.length - 1)) * 100
                    : 50) + "%",
              }}
            >
              <i style={{ bottom: (values[index] / max) * 100 + "%" }} />
            </div>
            <input
              aria-label="Sales period"
              type="range"
              min="0"
              max={points.length - 1}
              value={index}
              onChange={(e) => setCursor(Number(e.target.value))}
              onPointerMove={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                setCursor(
                  Math.max(
                    0,
                    Math.round(
                      ((e.clientX - box.left) / box.width) *
                        (points.length - 1),
                    ),
                  ),
                );
              }}
            />
            <div className="axis">
              {ticks.map((i) => (
                <span key={i}>{points[i].period}</span>
              ))}
            </div>
          </div>
          <output role="tooltip" className="text-break" aria-live="polite">
            {point.period} &middot; {point.orderCount} orders &middot; Value{" "}
            {money(point.orderValue)} &middot; Paid {money(point.paidRevenue)}
          </output>
        </>
      )}
    </Panel>
  );
}
export function OrderChart({ data }) {
  const total = data.current.orderCount;
  const palette = [...colors, "#207954", "#d3425b"];

  return (
    <Panel title="Order Status" className="order-chart">
      <div className="ring">
        <svg viewBox="0 0 100 100" width="100%" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r="43"
            fill="none"
            stroke="#edf1f8"
            strokeWidth="11"
          />
          {data.statuses.map((row, i) => {
            const start = total
              ? (100 *
                  data.statuses.slice(0, i).reduce((n, x) => n + x.count, 0)) /
                total
              : 0;
            const pct = total ? (100 * row.count) / total : 0;

            return (
              row.count > 0 && (
                <circle
                  key={row.status}
                  cx="50"
                  cy="50"
                  r="43"
                  transform="rotate(-90 50 50)"
                  fill="none"
                  stroke={palette[i]}
                  strokeWidth="11"
                  pathLength="100"
                  strokeDasharray={pct + " " + (100 - pct)}
                  strokeDashoffset={-start}
                />
              )
            );
          })}
        </svg>
        <div>
          <strong>{total}</strong>
          {data.range.mode === "test" ? "Test orders" : "Orders"}
        </div>
      </div>
      <div className="ring-key" style={{ gridTemplateColumns: "1fr" }}>
        {data.statuses.map((row, i) => (
          <div key={row.status}>
            <i style={{ background: palette[i] }} />
            {row.status}
            <b>
              {row.count} ({row.percent}%)
            </b>
          </div>
        ))}
      </div>
    </Panel>
  );
}
export function Revenue({ data }) {
  const labels = {
    paidRevenue: "Actual paid revenue",
    grossOrderValue: "Gross order value",
    orderValue: "Order value",
    gross: "Gross merchandise",
    discounts: "Coupon discounts",
    net: "Net merchandise",
    shipping: "Shipping",
    tax: "Tax",
    unpaid: "Unpaid value",
    cancelled: "Cancelled value",
    average: "Average order",
  };
  return (
    <Panel title="Revenue">
      <div className="mb-3">
        {["current", "previous"].map((key) => {
          const value = data[key].paidRevenue;
          const max = Math.max(
            1,
            Number(data.current.paidRevenue),
            Number(data.previous.paidRevenue),
          );
          return (
            <div key={key} className="mb-2">
              <small>
                {key === "current" ? "Selected" : "Previous"} paid revenue
                &middot; {money(value)}
              </small>
              <div className="progress" style={{ height: 8 }}>
                <div
                  className="progress-bar"
                  style={{
                    width: (Number(value) / max) * 100 + "%",
                    background: colors[key === "current" ? 0 : 1],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>USD</th>
              <th>Selected</th>
              <th>Previous</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(labels).map(([key, title]) => (
              <tr key={key}>
                <td>{title}</td>
                <td>{money(data.current[key])}</td>
                <td>{money(data.previous[key])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        Previous period {data.range.previousStart} to {data.range.previousEnd}.
        Order value change {growth(data.growth.orderValue)}.
      </small>
      {!Number(data.current.paidRevenue) && (
        <p className="mt-2">
          No qualifying paid orders. Test, cancelled, unpaid and refunded orders
          contribute no paid revenue.
        </p>
      )}
      <small>
        {data.current.refundedCount} refunded orders. Refund amounts are not
        recorded.
      </small>
    </Panel>
  );
}
