import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import { Heading, Panel } from "./ui";
import { useRemote, mutate } from "../hooks/useOrders";

const base = "/admin/coupons";
const statuses = [
  "Active",
  "Inactive",
  "Scheduled",
  "Expired",
  "Usage Limit Reached",
];
const labels = {
  code: "Coupon code",
  name: "Coupon name",
  description: "Description",
  discount_type: "Discount type",
  discount_value: "Discount value",
  minimum: "Minimum order ($)",
  maximum: "Maximum discount ($)",
  total_limit: "Total usage limit",
  customer_limit: "Per-customer limit",
  starts_at: "Start (UTC)",
  expires_at: "Expiry (UTC)",
  active: "Activation",
};
const empty = { search: "", type: "", status: "", page: 1 };
const date = (value) => new Date(value).toLocaleString();
const display = (c) =>
  c.discount_type === "percentage"
    ? Number(c.discount_value) + "%"
    : "$" + c.discount_value;
function Editor({ row = {}, save, busy, back }) {
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    for (const key of ["total_limit", "customer_limit"])
      values[key] = values[key] ? Number(values[key]) : null;
    values.active = values.active === "true";
    values.maximum = values.maximum || null;
    for (const key of ["starts_at", "expires_at"])
      values[key] =
        new Date(values[key] + "Z").toISOString().slice(0, 19) + "Z";
    save(row.id ? "/" + row.id : "", row.id ? "PUT" : "POST", values);
  }
  function field(key) {
    const props = {
      name: key,
      className: "form-control",
      defaultValue: row[key] ?? "",
    };
    if (key === "description") return <textarea {...props} maxLength={500} />;
    if (key === "active")
      return (
        <select {...props} defaultValue={String(row.active !== 0)}>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      );
    if (key === "discount_type")
      return (
        <select {...props} defaultValue={row[key] || "percentage"}>
          <option value="percentage">Percentage</option>
          <option value="fixed">Fixed amount</option>
        </select>
      );
    if (key.endsWith("_at"))
      return (
        <input
          {...props}
          required
          type="datetime-local"
          step="1"
          defaultValue={row[key]?.slice(0, 19) || ""}
        />
      );
    if (key === "code" || key === "name")
      return (
        <input {...props} required maxLength={key === "code" ? 40 : 100} />
      );
    const limit = key.endsWith("_limit");
    return (
      <input
        {...props}
        type="number"
        min={limit ? 1 : key === "minimum" ? 0 : 0.01}
        step={limit ? 1 : 0.01}
        required={!limit && key !== "maximum"}
        defaultValue={row[key] ?? (key === "minimum" ? "0" : "")}
      />
    );
  }
  return (
    <form onSubmit={submit}>
      <p>
        Enter times in UTC. Leave optional limits and the maximum discount blank
        for no cap.
      </p>
      <div className="row g-3">
        {Object.entries(labels).map(([key, title]) => (
          <label className="col-12 col-md-6" key={key}>
            {title}
            {field(key)}
          </label>
        ))}
      </div>
      <div className="d-flex flex-wrap gap-2 mt-3">
        <button className="primary" disabled={busy}>
          {busy ? "Saving..." : "Save coupon"}
        </button>
        <button
          className="btn btn-outline-secondary"
          type="button"
          disabled={busy}
          onClick={back}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function Coupons() {
  const [filters, setFilters] = useState(empty);
  const [mode, setMode] = useState("list");
  const [id, setId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const params = new URLSearchParams({ page: filters.page });
  for (const key of ["search", "type", "status"])
    if (filters[key]) params.set(key, filters[key]);
  const list = mode === "list";
  const {
    data,
    error: loadError,
    reload,
  } = useRemote(
    mode === "add" ? null : list ? base + "?" + params : base + "/" + id,
    null,
    list && filters.search ? 200 : 0,
  );
  function open(next, row) {
    setError("");
    setMode(next);
    setId(row?.id);
  }
  const back = () => open("list");
  async function save(path, method, body) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await mutate(base + path, method, body);
      if (method === "POST") setFilters(empty);
      else if (list && data.coupons.length === 1 && filters.page > 1)
        setFilters({ ...filters, page: filters.page - 1 });
      back();
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  function actions(c) {
    const action = c.active ? "Deactivate" : "Activate";
    return (
      <div className="d-flex flex-wrap gap-2">
        {list && (
          <button className="primary" onClick={() => open("details", c)}>
            View details
          </button>
        )}
        <button
          className="btn btn-outline-secondary"
          disabled={busy}
          onClick={() => open("edit", c)}
        >
          Edit
        </button>
        <button
          className="btn btn-outline-secondary"
          disabled={busy}
          onClick={() =>
            window.confirm(action + " " + c.code + "?") &&
            save("/" + c.id + "/status", "PATCH", { active: !c.active })
          }
        >
          {action}
        </button>
        <button
          className="btn btn-outline-danger"
          disabled={busy}
          onClick={() =>
            window.confirm("Delete " + c.code + "?") &&
            save("/" + c.id, "DELETE")
          }
        >
          Delete
        </button>
      </div>
    );
  }
  const update = (key) => (e) =>
    setFilters({ ...filters, [key]: e.target.value, page: 1 });
  return (
    <div className="stack">
      <Heading
        title="Coupons"
        subtitle="Manage merchandise discounts and usage limits."
      >
        {list ? (
          <button className="primary" onClick={() => open("add")}>
            <FiPlus /> Add Coupon
          </button>
        ) : (
          <button className="primary" disabled={busy} onClick={back}>
            Back to coupons
          </button>
        )}
      </Heading>
      <Panel
        title={
          {
            list: "Coupon directory",
            add: "Add Coupon",
            edit: "Edit Coupon",
            details: "Coupon details",
          }[mode]
        }
      >
        {list && (
          <div className="d-flex flex-wrap gap-2 mb-3">
            <input
              type="search"
              className="form-control w-auto mw-100 flex-grow-1"
              aria-label="Search coupons"
              placeholder="Search code or name"
              maxLength={100}
              value={filters.search}
              onChange={update("search")}
            />
            <select
              className="form-select w-auto mw-100"
              aria-label="Coupon status"
              value={filters.status}
              onChange={update("status")}
            >
              <option value="">All statuses</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              className="form-select w-auto mw-100"
              aria-label="Discount type"
              value={filters.type}
              onChange={update("type")}
            >
              <option value="">All types</option>
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed</option>
            </select>
            <button
              className="btn btn-outline-secondary"
              onClick={() => setFilters(empty)}
            >
              Clear filters
            </button>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {mode === "add" || (mode === "edit" && data) ? (
          <Editor row={data} back={back} busy={busy} save={save} />
        ) : loadError ? (
          <p role="alert">
            {loadError} <button onClick={reload}>Retry</button>
          </p>
        ) : !data ? (
          <p role="status">Loading coupons...</p>
        ) : mode === "details" ? (
          <div className="text-break">
            <h3>
              {data.code} &middot; {data.name}
            </h3>
            <p>{data.description}</p>
            <p>
              {data.status} &middot; {data.discount_type} &middot;{" "}
              {display(data)}
            </p>
            <p>
              Minimum ${data.minimum} &middot; Maximum discount{" "}
              {data.maximum ? "$" + data.maximum : "Unlimited"}
            </p>
            <p>
              Used {data.used} / {data.total_limit ?? "Unlimited"} &middot; Per
              customer {data.customer_limit ?? "Unlimited"}
            </p>
            <p>
              Starts {date(data.starts_at)} &middot; Expires{" "}
              {date(data.expires_at)}
            </p>
            {actions(data)}
          </div>
        ) : !data.total ? (
          <p className="empty">No coupons found.</p>
        ) : (
          <>
            <p>{data.total} coupons</p>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    {[
                      "Code",
                      "Name",
                      "Type",
                      "Value",
                      "Minimum",
                      "Used / limit",
                      "Start",
                      "Expiry",
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.coupons.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <b>{c.code}</b>
                      </td>
                      <td>{c.name}</td>
                      <td>{c.discount_type}</td>
                      <td>{display(c)}</td>
                      <td>${c.minimum}</td>
                      <td>
                        {c.used} / {c.total_limit ?? "Unlimited"}
                      </td>
                      <td>{date(c.starts_at)}</td>
                      <td>{date(c.expires_at)}</td>
                      <td>{c.status}</td>
                      <td>{actions(c)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
              <button
                className="btn btn-outline-secondary"
                disabled={filters.page === 1}
                onClick={() =>
                  setFilters({ ...filters, page: filters.page - 1 })
                }
              >
                Previous
              </button>
              {filters.page} / {Math.ceil(data.total / 10)}
              <button
                className="btn btn-outline-secondary"
                disabled={filters.page * 10 >= data.total}
                onClick={() =>
                  setFilters({ ...filters, page: filters.page + 1 })
                }
              >
                Next
              </button>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}
