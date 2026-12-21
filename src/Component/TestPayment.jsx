import { useState } from "react";
import { mutate, useRemote } from "../hooks/useOrders";
import { useProductsUpdate } from "../hooks/useProducts";

function Refunds({ row, busy, submit }) {
  const { data, error } = useRemote("/admin/payments/" + row.id + "/refunds", null, 0, row.refunded_amount);
  const [key, setKey] = useState(() => crypto.randomUUID());
  return (
    <details className="mt-2">
      <summary>Test refunds · USD ${row.refunded_amount}</summary>
      {error && <p role="alert">{error}</p>}
      {data?.map((entry) => (
        <p key={entry.id} className="text-break">
          #{entry.id} · USD ${entry.amount} · {entry.status} · {entry.reason} ·
          {entry.admin_id ? " Admin #" + entry.admin_id : " Legacy or system"} · {new Date(entry.completed_at).toLocaleString()}
        </p>
      ))}
      {row.status !== "Refunded" && (
        <form onChange={() => setKey(crypto.randomUUID())} onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = Object.fromEntries(new FormData(form));
          submit("refunds", { ...values, key }).then((ok) => {
            if (ok) {
              form.reset();
              setKey(crypto.randomUUID());
            }
          });
        }}>
          <label className="d-block">Refund USD
            <input required name="amount" inputMode="decimal" placeholder="0.00" className="form-control" />
          </label>
          <label className="d-block">Refund reason
            <input required name="reason" maxLength={255} className="form-control" />
          </label>
          <button disabled={busy} className="btn btn-outline-secondary mt-2">Simulate refund</button>
        </form>
      )}
    </details>
  );
}

export default function TestPayment({ order, admin, refresh }) {
  const { data, error, reload } = useRemote(
    admin
      ? "/admin/payments?order=" + order.id
      : "/orders/" + order.id + "/payments",
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { notifyInventoryChange } = useProductsUpdate();
  const row = data?.[0];
  async function run(action, refund) {
    setBusy(true);
    setMessage("");
    try {
      if (action) {
        const path = "/payments/" + row.id;
        if (admin && refund)
          await mutate("/admin" + path + "/refunds", "POST", refund);
        else if (admin)
          await mutate("/admin" + path + "/simulate", "POST", {
            status: action,
          });
        else
          await mutate(
            path + "/" + action,
            "POST",
            action === "retry" ? { key: crypto.randomUUID() } : {},
          );
        notifyInventoryChange();
        window.dispatchEvent(new Event("orders-updated"));
      }
      reload();
      refresh();
      return true;
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!row)
    return (
      <p role="status">
        {error || "Loading test payment..."}{" "}
        {error && <button onClick={refresh}>Refresh</button>}
      </p>
    );
  const pending = ["Pending", "Processing"].includes(row.status);
  const actions = admin
    ? pending
      ? [
          "Paid",
          "Failed",
          "Expired",
          "Cancelled",
          ...(row.status === "Pending" ? ["Processing"] : []),
        ]
      : ["Paid", "Partially Refunded"].includes(row.status)
        ? ["Refunded"]
        : []
    : pending
      ? ["cancel"]
      : row.status === "Failed"
        ? ["retry", "cancel"]
        : [];
  return (
    <section className="mb-3">
      <h3 className="h6">
        Test payment &middot; {row.status} &middot; USD ${row.amount}
      </h3>
      {order.status === "Pending" && (pending || row.status === "Failed") && (
        <p>
          Reserved for 15 minutes from checkout.{" "}
          {admin
            ? "Choose a simulated result."
            : "A local admin controls the simulated result."}
        </p>
      )}
      {data.length > 1 && (
        <details>
          <summary>Payment attempts</summary>
          {data.map((p) => (
            <p key={p.id}>
              #{p.id} &middot; {p.status}
            </p>
          ))}
        </details>
      )}
      <div className="d-flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action}
            className="btn btn-outline-secondary"
            disabled={busy}
            onClick={() => run(action)}
          >
            {admin
              ? "Test " + action
              : action === "cancel"
                ? "Cancel test order"
                : "Retry test payment"}
          </button>
        ))}
        <button
          className="btn btn-outline-secondary"
          disabled={busy}
          onClick={() => run()}
        >
          {busy ? "Checking..." : "Refresh payment"}
        </button>
      </div>
      {admin && row.verified_at && <Refunds key={row.id} row={row} busy={busy} submit={run} />}
      {!admin && row.verified_at && row.refunded_amount !== "0.00" && <p>Refunded USD ${row.refunded_amount}</p>}
      {message && <p role="alert">{message}</p>}
    </section>
  );
}
