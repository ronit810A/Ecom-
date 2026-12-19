import { useState } from "react";
import { mutate, useRemote } from "../hooks/useOrders";

const labels = {
  fullName: "Full name",
  phone: "Phone",
  line1: "Address line 1",
  line2: "Address line 2 (optional)",
  city: "City",
  state: "State or region",
  postalCode: "Postal code",
  country: "Country",
};

export function Address({ value }) {
  return (
    <address className="text-break mb-2">
      <strong>{value.fullName}</strong> &middot; {value.phone}
      <br />
      {[
        value.line1,
        value.line2,
        value.city,
        value.state,
        value.postalCode,
        value.country,
      ]
        .filter(Boolean)
        .join(", ")}
    </address>
  );
}

export default function AddressBook({ children, country = "" }) {
  const { data, error, reload } = useRemote("/addresses");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState({});
  async function save(method, path, body) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const rows = await mutate("/addresses" + path, method, body);
      if (method === "POST") {
        const added = rows.find(
          (row) => !data.some((old) => old.id === row.id),
        );
        if (added) setSelected((prev) => ({ ...prev, shippingId: added.id }));
      }
      if (method === "PATCH") setSelected({});
      setEditing(null);
      reload();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (error)
    return (
      <p role="alert">
        {error} <button onClick={reload}>Retry</button>
      </p>
    );
  if (!data) return <p role="status">Loading addresses...</p>;
  const selectedRow = (key) => data.find((row) => row.id === selected[key]);
  const shipping = selectedRow("shippingId") || data[0];
  const billing = selectedRow("billingId") || shipping;
  function picker(key, title, row) {
    return (
      <label className="d-block mb-2">
        {title}
        <select
          className="form-select"
          value={key === "billingId" ? selectedRow(key)?.id || "" : row.id}
          onChange={(e) =>
            setSelected({ ...selected, [key]: Number(e.target.value) })
          }
        >
          {key === "billingId" && <option value="">Same as shipping</option>}
          {data.map((a) => (
            <option key={a.id} value={a.id}>
              {a.address.fullName} - {a.address.line1}, {a.address.city}{" "}
              {a.is_default ? "(default)" : ""}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      <section className="mb-3">
        <h2>{children ? "Delivery addresses" : "Saved addresses"}</h2>
        {message && <p role="alert">{message}</p>}
        {!editing && children && shipping && (
          <>
            {picker("shippingId", "Shipping address", shipping)}
            <Address value={shipping.address} />
            {picker("billingId", "Billing address", billing)}
            {billing !== shipping && <Address value={billing.address} />}
          </>
        )}
        {!editing &&
          !children &&
          data.map((row) => (
            <div className="border-bottom py-3" key={row.id}>
              {!!row.is_default && <small>Default address</small>}
              <Address value={row.address} />
              <div className="d-flex flex-wrap gap-2">
                <button
                  className="btn btn-outline-secondary"
                  disabled={busy}
                  onClick={() => setEditing(row)}
                >
                  Edit
                </button>
                {!row.is_default && (
                  <button
                    className="btn btn-outline-secondary"
                    disabled={busy}
                    onClick={() => save("PATCH", "/" + row.id + "/default")}
                  >
                    Make default
                  </button>
                )}
                <button
                  className="btn btn-outline-danger"
                  disabled={busy}
                  onClick={() =>
                    window.confirm("Delete this saved address?") &&
                    save("DELETE", "/" + row.id)
                  }
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        {!editing && !data.length && (
          <p>Add your first address to get started.</p>
        )}
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(
                editing.id ? "PUT" : "POST",
                editing.id ? "/" + editing.id : "",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            <div className="row g-2">
              {Object.entries(labels).map(([key, title]) => (
                <label key={key} className="col-12 col-md-6">
                  {title}
                  <input
                    className="form-control"
                    required={key !== "line2"}
                    name={key}
                    type={key === "phone" ? "tel" : "text"}
                    defaultValue={
                      editing.address?.[key] ??
                      (key === "country" ? country : "")
                    }
                  />
                </label>
              ))}
            </div>
            <button disabled={busy} className="btn btn-dark mt-2">
              Save address
            </button>
            <button
              type="button"
              disabled={busy}
              className="btn mt-2"
              onClick={() => {
                setEditing(null);
                setMessage("");
              }}
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            className="btn btn-outline-secondary mt-2"
            disabled={busy}
            onClick={() => setEditing({})}
          >
            Add address
          </button>
        )}
      </section>
      {children &&
        shipping &&
        !editing &&
        children({ shippingId: shipping.id, billingId: billing.id })}
    </>
  );
}
