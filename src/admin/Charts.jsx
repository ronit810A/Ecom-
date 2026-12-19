import { useRemote } from "../hooks/useOrders";
import { request } from "../hooks/auth";
import { useEffect, useId, useState } from "react";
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

export function Metrics({ items = [] }) {
  const [orderCount,setOrderCount] = useState("...");
  const [count, setCount] = useState("...");
  useEffect(() => {
    let current = true;
    function refresh() {
      request("/admin/orders?limit=1")
        .then(({ total }) => { if (current) setOrderCount(total); })
        .catch(() => { if (current) setOrderCount("Unavailable"); });
      request("/admin/customers?limit=1")
        .then(({ total }) => { if (current) setCount(total); })
        .catch(() => { if (current) setCount("Unavailable"); });
    }
    refresh();
    window.addEventListener("focus", refresh);
    const timer = setInterval(refresh, 60000);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const realStats = [
    ["Total Products", items.length, FiBox],
    ["Total Orders", orderCount, FiShoppingBag],
    ["Total Customers", count, FiUsers],
    ["Total Revenue", "N/A", FiDollarSign],
  ];

  return (
    <div className="metrics">
      {realStats.map(([name, value, Icon], i) => (
        <div
          key={name}
          className="panel metric"
          style={{ "--tone": colors[i] }}
        >
          <div className="metric-title">
            <span className="tile">
              <Icon />
            </span>
            {name}
          </div>

          <strong>{value}</strong>

          <small>
            {i === 0 ? "Total database products" : i === 1 ? "Includes test orders" : i === 2 ? "Registered customers" : "Not connected yet"}
          </small>
        </div>
      ))}
    </div>
  );
}

const series = {
  30: [
    [
      900, 1650, 1420, 2360, 2050, 2840, 2210, 1780, 2250, 3190, 2760, 3030,
      3870, 3350, 2680, 2450, 2910, 3650, 3480, 4210, 3740, 2990, 3490, 4130,
      3920, 4680, 4080, 3630, 4190, 4790,
    ],
    [
      650, 920, 760, 1130, 1210, 1650, 1260, 990, 1450, 1870, 1690, 2050, 2430,
      2120, 1600, 1710, 2180, 2490, 1930, 2750, 2610, 2350, 2580, 2900, 2570,
      3180, 2600, 2470, 3120, 3370,
    ],
  ],
  7: [
    [2350, 3200, 2650, 4120, 2870, 3094, 3400],
    [1650, 2120, 1450, 3190, 2380, 2700, 2970],
  ],
};

export function Sales({ period }) {
  return (
    <Panel title="Sales Overview" className="sales">
      <div className="empty">
        <p>Sales data is not connected yet.</p>
        <small>Last {period} days</small>
      </div>
    </Panel>
  );
}

export function OrderChart({ period }) {
  const { data,error,reload } = useRemote("/admin/orders/summary?days="+period);
  useEffect(() => {
    window.addEventListener("orders-updated",reload);
    return () => window.removeEventListener("orders-updated",reload);
  },[reload]);
  return (
    <Panel title="Order Status" className="order-chart">
      <div className="empty">
        <div>{error || (!data ? "Loading..." : data.length ? data.map(row=><p key={row.status}>{row.status} &middot; {row.count}</p>) : "No orders yet.")}</div>
        <small>Last {period} days</small>
      </div>
    </Panel>
  );
}
export function Revenue() {
  return (
    <Panel title="Revenue">
      <div className="empty">
        <p>Revenue data is not connected yet.</p>
      </div>
    </Panel>
  );
}