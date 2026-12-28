import { demoHistory, demoMode } from "../data/demoCheckout";
import OrderSummary from "./OrderSummary";
import TestPayment from "./TestPayment";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { mutate, useRemote } from "../hooks/useOrders";
import { useProductsUpdate } from "../hooks/useProducts";
import { useAuth } from "../hooks/auth";
import { Address } from "./AddressBook";
import { resolveProductImage } from "../data/product";

const date = (value) => new Date(value).toLocaleString();
const statuses = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function Progress({ result }) {
  return result.error ? (
    <p role="alert">
      {result.error} <button onClick={result.reload}>Retry</button>
    </p>
  ) : (
    <p role="status">Loading orders...</p>
  );
}

export function Details({ id, admin, back }) {
  const path = (admin ? "/admin" : "") + "/orders/" + id;
  const result = useRemote(path);
  const order = result.data;
  const { notifyInventoryChange } = useProductsUpdate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function change(status) {
    if (
      !window.confirm(
        "Simulate " +
          status +
          " for test order " +
          order.order_number +
          "?" +
          (status === "Cancelled"
            ? " Any deducted stock will be returned to inventory."
            : status === "Shipped"
              ? " This ends the cancellation window."
              : ""),
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      await mutate(path + "/status", "PATCH", { status });
      if (status === "Cancelled") notifyInventoryChange();
      result.reload();
      window.dispatchEvent(new Event("orders-updated"));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="text-break">
      {back && (
        <button className="btn btn-outline-secondary mb-3" onClick={back}>
          Back to orders
        </button>
      )}
      {!order ? (
        <Progress result={result} />
      ) : (
        <>
          <h2>#{order.order_number}</h2>
          {!!order.is_test && (
            <p>
              <strong>Test order</strong> &middot; All statuses are simulated.
              No payment or delivery.
            </p>
          )}
          <p>
            Created {date(order.created_at)} &middot; Updated{" "}
            {date(order.updated_at)}
          </p>
          <p>
            {order.status} &middot; {order.payment_method} &middot;{" "}
            {order.payment_status}
          </p>
          {!!order.is_test && order.payment_method === "Online Test" && (
            <TestPayment order={order} admin={admin} refresh={result.reload} />
          )}
          {admin && (
            <p>
              Customer #{order.customer_id} &middot; {order.full_name} &middot;{" "}
              {order.email} {order.phone}
            </p>
          )}
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <h3 className="h6">Shipping</h3>
              <Address value={order.shipping_address} />
            </div>
            <div className="col-12 col-md-6">
              <h3 className="h6">Billing</h3>
              <Address value={order.billing_address} />
            </div>
          </div>
          {order.lines.map((line) => (
            <div
              className="border-bottom py-2 d-flex flex-wrap align-items-center gap-2"
              key={line.id}
            >
              {line.image && (
                <img
                  src={resolveProductImage(line.image)}
                  style={{ width: 44, height: 44, objectFit: "contain" }}
                  alt=""
                />
              )}
              <span>
                {line.name} &middot; {line.quantity} &times; ${line.unit_price}
              </span>
              <strong className="ms-auto">${line.line_total}</strong>
            </div>
          ))}
          <p className="mt-3">
            Subtotal ${order.subtotal} &middot; Shipping ${order.shipping}{" "}
            &middot; Tax ${order.tax} &middot;{" "}
            {order.couponCode ? "Coupon " + order.couponCode : "Discount"} $
            {order.discount}
          </p>
          <p>
            <strong>Total ${order.total}</strong>
          </p>
          {order.notes && <p>Notes &middot; {order.notes}</p>}
          {message && <p role="alert">{message}</p>}
          {admin && !!order.is_test && (
            <div className="d-flex flex-wrap gap-2">
              {order.next.map((status) => (
                <button
                  key={status}
                  className="primary"
                  disabled={busy}
                  onClick={() => change(status)}
                >
                  Simulate {status}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function DemoHistory({ customer }) {
  const orders = demoHistory(customer);
  return (
    <>
      <p>Simulations only. This tab keeps your latest 20 demo orders.</p>
      {!orders.length && <p>No demo orders yet.</p>}
      {orders.map((order) => (
        <div key={order.id} className="border-bottom py-2 text-break">
          <Link to={"/orders/" + order.id}>Simulated order #{order.id}</Link>
          <p>{date(order.created)} &middot; ${order.total}</p>
        </div>
      ))}
    </>
  );
}

function DemoDetails({ customer, id, confirmation }) {
  const order = demoHistory(customer).find((entry) => entry.id === id);
  if (!order) return <p>Demo order unavailable in this tab.</p>;
  return (
    <>
      {confirmation && <p role="status">Demo checkout complete.</p>}
      <h2 className="text-break">Simulated order #{order.id}</h2>
      <p>{date(order.created)} &middot; No payment or delivery.</p>
      <OrderSummary data={order} />
    </>
  );
}

export function OrderPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { user, loading, error } = useAuth();
  return (
    <main className="container navigation-page">
      <h1>{demoMode ? "Demo order" : state?.confirmation ? "Test order recorded" : "Order details"}</h1>
      <section className="navigation-panel checkout-review">
        {loading || error ? (
          <p>{error || "Checking session..."}</p>
        ) : demoMode && user?.role === "customer" ? (
          <DemoDetails customer={user.id} id={id} confirmation={state?.confirmation} />
        ) : user?.role === "customer" && /^[1-9]\d*$/.test(id) ? (
          <Details key={user.id} id={id} />
        ) : (
          <Link to="/login">Sign in as a customer</Link>
        )}
        <Link to="/account">My account</Link>
        <Link to="/shop">Continue shopping</Link>
      </section>
    </main>
  );
}

export function OrderList({
  admin = false,
  recent = false,
  provided,
  customer,
  search = "",
}) {
  const [query, setQuery] = useState({
    search,
    status: "",
    payment: "",
    page: 1,
  });
  const [id, setId] = useState(null);
  const params = new URLSearchParams({
    page: query.page,
    limit: recent ? 5 : 10,
  });
  for (const key of ["search", "status", "payment"])
    if (query[key]) params.set(key, query[key]);
  if (customer) params.set("customer", customer);
  const result = useRemote(
    id || provided ? null : (admin ? "/admin" : "") + "/orders?" + params,
    null,
    query.search ? 220 : 0,
  );
  const data = provided ? { orders: provided } : result.data;
  const update = (key) => (e) =>
    setQuery({ ...query, [key]: e.target.value, page: 1 });
  if (id) return <Details id={id} admin back={() => setId(null)} />;
  return (
    <>
      {admin && !recent && !customer && (
        <div className="d-flex flex-wrap gap-2 mb-3">
          <input
            type="search"
            className="form-control w-auto flex-grow-1 mw-100"
            aria-label="Search orders"
            placeholder="Order number, name or email"
            maxLength={254}
            value={query.search}
            onChange={update("search")}
          />
          <select
            aria-label="Order status"
            className="form-select w-auto"
            value={query.status}
            onChange={update("status")}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Payment status"
            className="form-select w-auto"
            value={query.payment}
            onChange={update("payment")}
          >
            <option value="">All payments</option>
            {["Unpaid", "Paid", "Refunded"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      )}
      {!data ? (
        <Progress result={result} />
      ) : !data.orders.length ? (
        <p>No orders found.</p>
      ) : (
        <>
          {!recent && <p>{data.total} orders</p>}
          <div className="table-responsive">
            <table className={admin ? "data-table" : "table text-nowrap"}>
              <thead>
                <tr>
                  <th>Order</th>
                  {admin && <th>Customer</th>}
                  <th>Date</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {row.is_test ? "Test " : ""}#{row.order_number}
                    </td>
                    {admin && <td>{row.full_name}</td>}
                    <td>
                      {provided
                        ? row.created_at + " IST"
                        : date(row.created_at)}
                    </td>
                    <td>
                      ${row.total}
                      {row.couponCode && (
                        <small className="d-block">
                          Subtotal ${row.subtotal} &middot; {row.couponCode} -$
                          {row.discount} &middot; Shipping ${row.shipping}
                        </small>
                      )}
                    </td>
                    <td>
                      {row.payment_method} &middot; {row.payment_status}
                    </td>
                    <td>{row.status}</td>
                    <td>
                      {admin ? (
                        <button
                          className="primary"
                          onClick={() => setId(row.id)}
                        >
                          View order
                        </button>
                      ) : (
                        <Link to={"/orders/" + row.id}>View order</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!recent && data.total > 10 && (
            <div className="d-flex flex-wrap gap-2 align-items-center mt-2">
              <button
                className="btn btn-outline-secondary"
                disabled={query.page === 1}
                onClick={() => setQuery({ ...query, page: query.page - 1 })}
              >
                Previous
              </button>
              {query.page} / {Math.ceil(data.total / 10)}
              <button
                className="btn btn-outline-secondary"
                disabled={query.page * 10 >= data.total}
                onClick={() => setQuery({ ...query, page: query.page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
