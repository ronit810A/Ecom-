import { useEffect, useState } from "react";
import { OrderList } from "../Component/Orders";
import { Address } from "../Component/AddressBook";
import { request } from "../hooks/auth";
import { Heading, Panel } from "./ui";

const base = "/admin/customers";
const initial = { search: "", status: "", page: 1 };
const date = value => new Date(value).toLocaleDateString();

export default function Customers() {
  const [filters, setFilters] = useState(initial);
  const [id, setId] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const { search, status, page } = filters;
  const refresh = () => setRevision(value => value + 1);

  useEffect(() => {
    let current = true;

    const params = new URLSearchParams({ search, page });
    if (status) params.set("status", status);
    const timer = setTimeout(async () => {
      try {
        setData(null);
        setError("");
        const result = await request(id ? base + "/" + id : base + "?" + params);
        if (!current) return;
        if (!id && page > 1 && !result.customers.length) {
          setFilters(prev => ({ ...prev, page: 1 }));
        } else setData(result);
      } catch (err) {
        if (current) setError(err.message);
      }
    }, search && !id ? 250 : 0);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [id, search, page, status, revision]);

  async function toggle(customer) {
    const active = customer.status === "active";
    if (!window.confirm((active ? "Deactivate " : "Activate ") + customer.email + "?")) return;
    setSaving(true);
    try {
      const { csrfToken } = await request("/auth/csrf");
      await request(base + "/" + customer.id + "/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ status: active ? "inactive" : "active" }),
      });
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const pages = Math.ceil((data?.total || 0) / 10);
  return <div className="stack">
    <Heading title="Customers" subtitle="Manage registered customer accounts." />
    <Panel title={id ? "Customer details" : "Customer directory"}>
      <div className="p-3">
        {id ? <button className="primary" onClick={() => setId(null)}>Back to customers</button> :
          <div className="d-flex flex-wrap gap-2 mb-3">
            <input className="form-control w-auto flex-grow-1 mw-100" type="search"
              aria-label="Search customers" placeholder="Search name or email" maxLength={254}
              value={search} onChange={e => setFilters({ search: e.target.value, status, page: 1 })} />
            <select className="form-select w-auto" aria-label="Account status" value={status}
              onChange={e => setFilters({ search, status: e.target.value, page: 1 })}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button className="btn btn-outline-secondary" onClick={() => setFilters(initial)}>Clear filters</button>
          </div>}
        {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
        {!error && !data && <p role="status">Loading customers...</p>}
        {id && data?.id && <div className="mt-3 text-break">
          <h3>{data.fullName} #{data.id}</h3>
          <p>{data.email} {data.phone && " / " + data.phone}</p>
          <p>Registered {date(data.registeredAt)} &middot; {data.status}</p>
          <h4>Saved addresses</h4>
          {!data.addresses.length && <p>No saved addresses.</p>}
          {data.addresses.map(row=><div key={row.id}>{!!row.is_default && <small>Default</small>}<Address value={row.address} /></div>)}
          <h4>Order history</h4>
          <p>Total orders {data.totalOrders} &middot; Paid spending ${data.paidSpending}</p>
          <p>Paid spending excludes test, cancelled, unpaid and refunded orders.</p>
          <OrderList admin customer={data.id} />
        </div>}
        {!id && data?.customers && <>
          <p aria-live="polite">{data.total} customers</p>
          {!data.total ? <p className="empty">No customers found.</p> : <>
            <div className="table-responsive">
              <table className="data-table">
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Registered</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{data.customers.map(customer => <tr key={customer.id}>
                  <td>#{customer.id}</td><td>{customer.fullName}</td><td>{customer.email}</td>
                  <td>{date(customer.registeredAt)}</td><td>{customer.status}</td>
                  <td><div className="d-flex gap-2 text-nowrap">
                    <button className="primary" onClick={() => setId(customer.id)}>View details</button>
                    <button className="btn btn-outline-secondary" disabled={saving} onClick={() => toggle(customer)}>
                      {customer.status === "active" ? "Deactivate" : "Activate"}
                    </button>
                  </div></td>
                </tr>)}</tbody>
              </table>
            </div>
            <div className="d-flex flex-wrap gap-2 align-items-center mt-3">
              <button className="btn btn-outline-secondary" disabled={page === 1}
                onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
              Page {page} of {pages}
              <button className="btn btn-outline-secondary" disabled={page >= pages}
                onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          </>}
        </>}
      </div>
    </Panel>
  </div>;
}
