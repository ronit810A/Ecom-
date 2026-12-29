const db = require("./config/db");
class RequestError extends Error {}
function check(ok, message = "Invalid request", status = 400) {
  if (!ok) throw Object.assign(new RequestError(message), { status });
}
async function transaction(work, customerId) {
  const conn = await db.getConnection();
  let reusable = true;
  try {
    await conn.beginTransaction();
    if (customerId) {
      // Serialize mutations for this account, including repeated submissions.
      const [[user]] = await conn.execute(
        "SELECT id FROM users WHERE id=? AND role='customer' AND is_active=1 FOR UPDATE",
        [customerId],
      );
      check(user, "Active customer account required", 403);
    }
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    try {
      await conn.rollback();
    } catch {
      reusable = false;
      conn.destroy();
    }
    throw error;
  } finally {
    if (reusable) conn.release();
  }
}

// The caller owns the product lock until the movement and its parent commit.
async function move(conn, actor, product, after, kind, order = null) {
  const before = product.stock;
  check(
    (kind === "manual" || (Number.isInteger(before) && before >= 0)) &&
      Number.isInteger(after) &&
      after >= 0 &&
      after <= 2147483647,
    "Inventory adjustment outside stock limits",
    409,
  );
  if (after === before) return;
  const [result] = await conn.execute(
    "UPDATE products SET stock=? WHERE id=? AND stock <=> ?",
    [after, product.id, before],
  );
  check(result.affectedRows === 1, "Stock changed. Refresh and retry.", 409);
  await conn.execute(
    "INSERT INTO inventory_movements (order_id,product_id,pending_product_id,actor_id,kind,stock_before,stock_after) VALUES (?,?,?,?,?,?,?)",
    [
      order,
      product.id,
      kind === "deduct" ? product.id : null,
      actor,
      kind,
      before,
      after,
    ],
  );
}

async function editStock(id, actor, stock, expected, updateDetails) {
  await transaction(async (conn) => {
    const [[product]] = await conn.execute(
      "SELECT id,stock FROM products WHERE id=? FOR UPDATE",
      [id],
    );
    check(product, "Product not found", 404);
    check(
      expected === undefined || expected === product.stock,
      "Stock changed. Reopen the product and retry.",
      409,
    );
    if (updateDetails) await updateDetails(conn);
    await move(conn, actor, product, stock, "manual");
  });
}

// The order is already locked. Older orders have no deductions to reverse.
async function releaseInventory(conn, order, actor, restore) {
  const [moves] = await conn.execute(
    "SELECT product_id,pending_product_id,stock_before,stock_after FROM inventory_movements WHERE order_id=? AND kind='deduct' ORDER BY product_id FOR UPDATE",
    [order],
  );
  if (!moves.length) return;
  const [lines] = await conn.execute(
    "SELECT product_id,quantity FROM order_items WHERE order_id=? ORDER BY product_id FOR UPDATE",
    [order],
  );
  const conflict = "Cannot reconcile order inventory. No changes were made.";
  check(lines.length === moves.length, conflict, 409);
  for (const [index, entry] of moves.entries()) {
    const quantity = entry.stock_before - entry.stock_after;
    check(
      entry.pending_product_id === entry.product_id &&
        lines[index].product_id === entry.product_id &&
        quantity > 0 &&
        lines[index].quantity === quantity,
      conflict,
      409,
    );
    if (restore) {
      const [[product]] = await conn.execute(
        "SELECT id,stock FROM products WHERE id=? FOR UPDATE",
        [entry.product_id],
      );
      check(product && Number.isInteger(product.stock), conflict, 409);
      await move(
        conn,
        actor,
        product,
        product.stock + quantity,
        "restore",
        order,
      );
    }
  }
  const [result] = await conn.execute(
    "UPDATE inventory_movements SET pending_product_id=NULL WHERE order_id=? AND kind='deduct' AND pending_product_id IS NOT NULL",
    [order],
  );
  check(result.affectedRows === moves.length, conflict, 409);
}

module.exports = {
  RequestError,
  check,
  transaction,
  move,
  releaseInventory,
  editStock,
};
