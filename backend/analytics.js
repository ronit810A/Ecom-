const { check } = require("./inventory");
const { view: couponView } = require("./routes/coupons");
const day = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const shift = (date, days) => iso(Date.parse(date) + days * day);
function range(q, now = Date.now()) {
  const period = q.period ?? "30d",
    mode = q.mode ?? "real";
  check(
    [
      "today",
      "yesterday",
      "7d",
      "30d",
      "90d",
      "month",
      "lastMonth",
      "year",
      "custom",
    ].includes(period) && ["real", "test"].includes(mode),
    "Invalid period or reporting mode.",
  );
  const today = iso(now + 330 * 60000),
    month = today.slice(0, 7) + "-01";
  let start = today,
    end = today;
  if (period === "custom") {
    for (const value of [q.start, q.end])
      check(
        typeof value === "string" &&
          /^20\d\d-\d\d-\d\d$/.test(value) &&
          Number.isFinite(Date.parse(value)) &&
          iso(value) === value,
        "Enter valid dates.",
      );
    start = q.start;
    end = q.end;
  } else {
    check(
      q.start === undefined && q.end === undefined,
      "Select custom dates first.",
    );
    if (period === "yesterday") start = end = shift(today, -1);
    if (period.endsWith("d")) start = shift(today, 1 - parseInt(period, 10));
    if (period === "month") start = month;
    if (period === "year") start = today.slice(0, 4) + "-01-01";
    if (period === "lastMonth") {
      end = shift(month, -1);
      start = end.slice(0, 7) + "-01";
    }
  }
  const days = (Date.parse(end) - Date.parse(start)) / day + 1;
  check(days >= 1 && days <= 1096, "Choose between 1 and 1,096 days.");
  const bucket = q.bucket ?? (days > 90 ? "month" : "day");
  check(["day", "month", "year"].includes(bucket), "Invalid grouping.");
  return {
    period,
    mode,
    start,
    end,
    until: shift(end, 1),
    previousStart: shift(start, -days),
    previousEnd: shift(start, -1),
    bucket,
    zone: "Asia/Kolkata",
  };
}
const args = (r) => [Number(r.mode === "test"), r.start, r.until];
const selected = "o.is_test=? AND o.created_at>=? AND o.created_at<?";
const valid = "o.status<>'Cancelled'";
const paid = valid + " AND o.is_test=0 AND o.payment_status='Paid'";
const financial = {
  orderCount: "Orders",
  validCount: "Non-cancelled",
  gross: "Gross merchandise",
  discounts: "Coupon discounts",
  net: "Net merchandise",
  grossOrderValue: "Gross order value",
  shipping: "Shipping",
  tax: "Tax",
  orderValue: "Order value",
  paidRevenue: "Paid revenue",
  unpaid: "Unpaid value",
  cancelled: "Cancelled value",
  refundedCount: "Refunded orders",
  average: "Average order value",
};
const amounts = {
  gross: "o.subtotal",
  discounts: "o.discount",
  net: "o.subtotal-o.discount",
  shipping: "o.shipping",
  tax: "o.tax",
  orderValue: "o.total",
  paidRevenue: "IF(" + paid + ",o.total,0)",
  unpaid: "IF(o.payment_status='Unpaid',o.total,0)",
  cancelled: "o.total",
};
const measures =
  `COUNT(*) orderCount,COALESCE(SUM(o.total),0.00) grossOrderValue,COUNT(IF(${valid},1,NULL)) validCount,
 COUNT(IF(${valid} AND o.payment_status='Refunded',1,NULL)) refundedCount,
 COALESCE(ROUND(AVG(IF(${valid},o.total,NULL)),2),0.00) average,` +
  Object.entries(amounts)
    .map(
      ([key, expr]) =>
        `COALESCE(SUM(IF(${key === "cancelled" ? "o.status='Cancelled'" : valid},${expr},0)),0.00) ${key}`,
    )
    .join(",");
async function totals(conn, r) {
  const [[row]] = await conn.execute(
    `SELECT ${measures} FROM orders o WHERE ${selected}`,
    args(r),
  );
  return row;
}
async function series(conn, r) {
  const width = { day: 10, month: 7, year: 4 }[r.bucket];
  const [rows] = await conn.execute(
    `SELECT LEFT(DATE_FORMAT(o.created_at,'%Y-%m-%d'),${width}) AS \`period\`,${measures}
 FROM orders o WHERE ${selected} GROUP BY \`period\` ORDER BY \`period\``,
    args(r),
  );
  const byPeriod = new Map(rows.map((row) => [row.period, row])),
    result = [];
  for (let date = r.start; date < r.until; date = shift(date, 1)) {
    const period = date.slice(0, width);
    if (result.at(-1)?.period === period) continue;
    result.push(
      byPeriod.get(period) ?? {
        period,
        orderCount: 0,
        validCount: 0,
        refundedCount: 0,
        grossOrderValue: "0.00",
        average: "0.00",
        ...Object.fromEntries(Object.keys(amounts).map((k) => [k, "0.00"])),
      },
    );
  }
  return result;
}
const statusNames = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];
// Legacy operations summary includes all orders in its rolling window.
async function orderGroups(conn, r, days) {
  const where = r ? selected : "o.created_at >= NOW() - INTERVAL ? DAY";
  const [rows] = await conn.execute(
    "SELECT o.status,COUNT(*) AS count FROM orders o WHERE " +
      where +
      " GROUP BY o.status",
    r ? args(r) : [days],
  );
  return rows;
}
async function statusCounts(conn, r) {
  const rows = await orderGroups(conn, r);
  const total = rows.reduce((sum, x) => sum + x.count, 0);
  return statusNames.map((status) => {
    const count = rows.find((row) => row.status === status)?.count ?? 0;
    return {
      status,
      count,
      percent: total ? Math.round((count * 10000) / total) / 100 : 0,
    };
  });
}
const currentStock = `SELECT COUNT(*) productCount,COALESCE(SUM(stock),0) units,
 COUNT(IF(stock>=6,1,NULL)) inStock,COUNT(IF(stock BETWEEN 1 AND 5,1,NULL)) lowStock,
 COUNT(IF(stock=0,1,NULL)) outOfStock,COUNT(IF(stock IS NULL,1,NULL)) unknownStock FROM products`;
const currentCustomers = `SELECT COUNT(*) customerCount,COUNT(IF(is_active=1,1,NULL)) activeCustomers,
 COUNT(IF(is_active=0,1,NULL)) inactiveCustomers,COUNT(IF(created_at>=? AND created_at<?,1,NULL)) newCustomers FROM users WHERE role='customer'`;
const orderRows = `SELECT o.id,o.order_number,o.customer_id,u.full_name,DATE_FORMAT(o.created_at,'%Y-%m-%d %H:%i:%s') created_at,
 o.subtotal,o.discount,r.code AS couponCode,o.shipping,o.tax,o.total,o.payment_method,o.payment_status,o.status,o.is_test,IF(${paid},o.total,0.00) paidRevenue
 FROM orders o JOIN users u ON u.id=o.customer_id LEFT JOIN coupon_redemptions r ON r.order_id=o.id WHERE ${selected}`;
const orderLines = `FROM orders o JOIN order_items i ON i.order_id=o.id WHERE ${selected} AND ${valid}`;
const productRows = `SELECT s.product_id,s.name,s.image,s.unitsOrdered,s.unitsSold,s.sales,p.stock FROM
 (SELECT i.product_id,i.name,i.image,SUM(i.quantity) unitsOrdered,
 SUM(IF(${paid},i.quantity,0)) unitsSold,SUM(i.line_total) sales
 ${orderLines} GROUP BY i.product_id,i.name,i.image) s LEFT JOIN products p ON p.id=s.product_id`;
function dimension(key) {
  const table = key === "brand" ? "brands" : "categories";
  return `WITH lineSales AS (SELECT i.product_id,SUM(i.quantity) qty,SUM(i.line_total) amount ${orderLines} GROUP BY i.product_id),
 assigned AS (SELECT IFNULL(NULLIF(p.${key},''),'Unassigned') label,COUNT(*) productCount,
 COALESCE(SUM(l.qty),0) unitsOrdered,COALESCE(SUM(l.amount),0.00) sales
 FROM products p LEFT JOIN lineSales l ON l.product_id=p.id GROUP BY label),
 groupsWithTotals AS (
 SELECT label,productCount,unitsOrdered,sales FROM assigned
 UNION ALL SELECT d.name,0,0,0.00 FROM ${table} d WHERE NOT EXISTS(SELECT 1 FROM assigned a WHERE a.label=d.name)
 UNION ALL SELECT 'Deleted product',0,qty,amount FROM lineSales WHERE product_id IS NULL)
 SELECT label,productCount,unitsOrdered,sales,COALESCE(ROUND(100*sales/NULLIF(SUM(sales) OVER(),0),2),0) contribution FROM groupsWithTotals`;
}
const customerRows = `SELECT u.id,u.full_name,IF(u.is_active,'Active','Inactive') account,
 DATE_FORMAT(u.created_at,'%Y-%m-%d') registered,COALESCE(s.orderCount,0) orderCount,COALESCE(s.orderValue,0.00) orderValue,
 COALESCE(s.paidRevenue,0.00) paidRevenue FROM users u LEFT JOIN
 (SELECT o.customer_id,COUNT(*) orderCount,SUM(o.total) orderValue,SUM(IF(${paid},o.total,0)) paidRevenue
 FROM orders o WHERE ${selected} AND ${valid} GROUP BY o.customer_id) s ON s.customer_id=u.id WHERE u.role='customer'`;
const movementRows = `SELECT m.product_id,SUM(IF(m.kind='deduct',m.stock_before-CAST(m.stock_after AS SIGNED),0)) deducted,
 SUM(IF(m.kind='restore',CAST(m.stock_after AS SIGNED)-m.stock_before,0)) restored,COUNT(IF(m.kind='manual',1,NULL)) adjustments,
 SUM(IF(m.kind='manual',CAST(m.stock_after AS SIGNED)-m.stock_before,0)) manualNet
 FROM inventory_movements m LEFT JOIN orders o ON o.id=m.order_id
 WHERE (o.is_test=? OR m.kind='manual') AND m.created_at>=? AND m.created_at<? GROUP BY m.product_id`;
const inventoryRows = `WITH movements AS (${movementRows})
 SELECT p.id product_id,p.name,p.stock,CASE WHEN p.stock IS NULL THEN 'Unknown' WHEN p.stock=0 THEN 'Out of stock'
 WHEN p.stock<=5 THEN 'Low stock' ELSE 'In stock' END stockState,COALESCE(m.deducted,0) deducted,COALESCE(m.restored,0) restored,
 COALESCE(m.adjustments,0) adjustments,COALESCE(m.manualNet,0) manualNet FROM products p LEFT JOIN movements m ON m.product_id=p.id
 UNION ALL SELECT m.product_id,'Deleted product',NULL,'Deleted',m.deducted,m.restored,m.adjustments,m.manualNet
 FROM movements m WHERE NOT EXISTS(SELECT 1 FROM products p WHERE p.id=m.product_id)`;
const effective = "r.restored_at IS NULL AND o.status<>'Cancelled'";
const couponRows = `SELECT r.coupon_id,r.code,COUNT(*) redemptions,COUNT(IF(${effective},1,NULL)) effective,
 COUNT(r.restored_at) restored,SUM(IF(${effective},r.amount,0)) discounts,SUM(IF(${effective},o.total,0)) orderValue
 FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id WHERE o.is_test=? AND r.redeemed_at>=? AND r.redeemed_at<?
 GROUP BY r.coupon_id,r.code`;
const dimensionColumns = {
  label: "Current assignment",
  productCount: "Products now",
  unitsOrdered: "Units ordered",
  sales: "Merchandise sales",
  contribution: "Share (%)",
};
// Order-date cohort. Each retry is a separate attempt, but only one attempt
// per order can be verified. Aggregate refunds before joining to avoid fan-out.
const paymentRows = `SELECT o.payment_method AS method,
 COALESCE(p.status,o.payment_status) AS paymentState,COUNT(*) AS attempts,
 COUNT(IF(p.status='Failed',1,NULL)) AS failedCount,
 COUNT(IF(p.status IN ('Pending','Processing'),1,NULL)) AS pendingCount,
 SUM(IF(p.verified_at IS NOT NULL,p.amount,0.00)) AS paidTestValue,
 SUM(COALESCE(f.refunded,0.00)) AS simulatedRefunds,
 SUM(IF(p.verified_at IS NOT NULL,p.amount,0.00)-COALESCE(f.refunded,0.00)) AS netSimulated,
 SUM(IF(${paid},o.total,0.00)) AS paidRevenue
 FROM orders o LEFT JOIN payment_transactions p ON o.is_test=1 AND p.order_id=o.id AND p.is_test=1
 LEFT JOIN (SELECT payment_id,SUM(amount) refunded FROM payment_refunds GROUP BY payment_id) f ON f.payment_id=p.id
 WHERE ${selected} GROUP BY o.payment_method,COALESCE(p.status,o.payment_status)`;
const reports = {
  payments: {
    sql: paymentRows,
    columns: {
      method: "Method", paymentState: "Payment status", attempts: "Attempts / COD orders",
      failedCount: "Failed attempts", pendingCount: "Pending incl. processing",
      paidTestValue: "Verified test USD", simulatedRefunds: "Simulated refunds USD",
      netSimulated: "Net simulated USD", paidRevenue: "Paid revenue USD",
    },
    sort: "method",
    search: ["method", "paymentState"],
  },
  sales: { columns: { period: "Period", ...financial }, sort: "period" },
  orders: {
    sql: orderRows,
    columns: {
      order_number: "Order",
      customer_id: "Customer ID",
      full_name: "Customer",
      created_at: "Created (IST)",
      subtotal: "Subtotal",
      couponCode: "Coupon",
      discount: "Discount",
      shipping: "Shipping",
      tax: "Tax",
      total: "Total",
      payment_method: "Method",
      payment_status: "Payment",
      status: "Status",
      paidRevenue: "Paid revenue",
    },
    search: ["order_number", "full_name", "status", "payment_status"],
    sort: "created_at",
  },
  products: {
    sql: productRows,
    columns: {
      product_id: "Product ID",
      image: "Image",
      name: "Product snapshot",
      unitsOrdered: "Units ordered",
      unitsSold: "Paid units",
      sales: "Merchandise sales",
      stock: "Stock now",
    },
    search: ["name", "product_id"],
    sort: "unitsOrdered",
  },
  categories: {
    sql: dimension("category"),
    columns: dimensionColumns,
    search: ["label"],
    sort: "sales",
  },
  brands: {
    sql: dimension("brand"),
    columns: dimensionColumns,
    search: ["label"],
    sort: "sales",
  },
  customers: {
    sql: customerRows,
    columns: {
      id: "Customer ID",
      full_name: "Customer",
      account: "Account now",
      registered: "Registered",
      orderCount: "Non-cancelled",
      orderValue: "Order value",
      paidRevenue: "Paid spending",
    },
    search: ["full_name", "id"],
    sort: "paidRevenue",
  },
  inventory: {
    sql: inventoryRows,
    columns: {
      product_id: "Product ID",
      name: "Product",
      stock: "Stock now",
      stockState: "Status now",
      deducted: "Deducted",
      restored: "Restored",
      adjustments: "Manual edits",
      manualNet: "Manual net units",
    },
    search: ["name", "product_id", "stockState"],
    sort: "deducted",
  },
  coupons: {
    sql: couponRows,
    columns: {
      coupon_id: "Coupon ID",
      code: "Code at checkout",
      redemptions: "Redemptions",
      effective: "Effective",
      restored: "Restored",
      discounts: "Discounts",
      orderValue: "Order value",
    },
    search: ["code"],
    sort: "effective",
  },
};
reports.revenue = reports.sales;

async function activity(conn, r) {
  const [rows] = await conn.execute(
    `SELECT DATE_FORMAT(event_at,'%Y-%m-%d %H:%i:%s') eventTime,description FROM (
   (SELECT o.created_at event_at,CONCAT('Order ',o.order_number) description FROM orders o WHERE ${selected} ORDER BY o.created_at DESC LIMIT 6)
   UNION ALL (SELECT r.redeemed_at,CONCAT('Coupon redeemed: ',r.code) FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id WHERE o.is_test=? AND r.redeemed_at>=? AND r.redeemed_at<? ORDER BY r.redeemed_at DESC LIMIT 6)
   UNION ALL (SELECT m.created_at,IF(m.kind='manual',CONCAT('Stock adjusted: #',m.product_id),CONCAT('Cancellation restored stock: ',o.order_number))
   FROM inventory_movements m LEFT JOIN orders o ON o.id=m.order_id WHERE (m.kind='manual' OR (o.is_test=? AND m.kind='restore')) AND m.created_at>=? AND m.created_at<? ORDER BY m.created_at DESC LIMIT 6)
   UNION ALL (SELECT created_at,'Customer registered' FROM users WHERE role='customer' AND created_at>=? AND created_at<? ORDER BY created_at DESC LIMIT 6)
 ) events ORDER BY event_at DESC LIMIT 4`,
    [...args(r), ...args(r), ...args(r), r.start, r.until],
  );
  return rows;
}
async function overview(conn, r) {
  const current = await totals(conn, r);
  const previous = await totals(conn, {
    ...r,
    start: r.previousStart,
    until: r.start,
  });
  const growth = {};
  // Round percentage changes to two places without losing decimal cents.
  const units = (value) => BigInt(String(value).replace(".", ""));
  for (const key of ["orderCount", "orderValue", "paidRevenue"]) {
    const prev = units(previous[key]),
      delta = units(current[key]) - prev;
    growth[key] = prev
      ? Number((delta * 10000n + (delta < 0n ? -prev : prev) / 2n) / prev) / 100
      : null;
  }
  const [[stock]] = await conn.execute(currentStock);
  const [[customers]] = await conn.execute(currentCustomers, [
    r.start,
    r.until,
  ]);
  const [recent] = await conn.execute(
    orderRows + " ORDER BY o.created_at DESC,o.id DESC LIMIT 5",
    args(r),
  );
  const [top] = await conn.execute(
    productRows + " ORDER BY unitsOrdered DESC,sales DESC,name LIMIT 5",
    args(r),
  );
  const [low] = await conn.execute(
    "SELECT id,name,image,stock,category FROM products WHERE stock BETWEEN 0 AND 5 ORDER BY stock,id LIMIT 5",
  );
  return {
    range: r,
    current,
    previous,
    growth,
    stock,
    customers,
    recent,
    top,
    low,
    statuses: await statusCounts(conn, r),
    series: await series(conn, r),
    activity: await activity(conn, r),
  };
}
async function summary(conn, type, r) {
  const one = async (sql, params = []) =>
    (await conn.execute(sql, params))[0][0];
  if (type === "payments")
    return one(`SELECT COALESCE(SUM(failedCount),0) failedCount,
      COALESCE(SUM(pendingCount),0) pendingCount,
      COALESCE(SUM(paidTestValue),0.00) paidTestValue,
      COALESCE(SUM(simulatedRefunds),0.00) simulatedRefunds,
      COALESCE(SUM(netSimulated),0.00) netSimulated,
      COALESCE(SUM(paidRevenue),0.00) paidRevenue FROM (${paymentRows}) v`, args(r));
  if (type === "customers")
    return {
      ...(await one(currentCustomers, [r.start, r.until])),
      ...(await one(
        `SELECT COUNT(IF(orderCount>0,1,NULL)) buyers,COUNT(IF(orderCount>1,1,NULL)) repeatBuyers,
   COALESCE(ROUND(SUM(orderValue)/NULLIF(SUM(orderCount),0),2),0.00) average FROM (${customerRows}) c`,
        args(r),
      )),
    };
  if (type === "inventory")
    return {
      ...(await one(currentStock)),
      ...(await one(
        `SELECT COALESCE(SUM(deducted),0) deducted,COALESCE(SUM(restored),0) restored,
  COALESCE(SUM(adjustments),0) adjustments,COALESCE(SUM(manualNet),0) manualNet FROM (${movementRows}) m`,
        args(r),
      )),
    };
  if (type === "coupons")
    return {
      ...(await one(`SELECT COUNT(*) couponCount,COUNT(IF(status='Active',1,NULL)) active,
  COUNT(IF(status='Inactive',1,NULL)) inactive,COUNT(IF(status='Expired',1,NULL)) expired,
  COUNT(IF(status='Scheduled',1,NULL)) scheduled,COUNT(IF(status='Usage Limit Reached',1,NULL)) exhausted FROM (${couponView}) c`)),
      ...(await one(
        `SELECT COALESCE(SUM(redemptions),0) redemptions,COALESCE(SUM(effective),0) effective,COALESCE(SUM(restored),0) restored,
    COALESCE(SUM(discounts),0.00) discounts,COALESCE(SUM(orderValue),0.00) orderValue FROM (${couponRows}) c`,
        args(r),
      )),
    };
  if (type === "orders")
    return Object.fromEntries(
      (await statusCounts(conn, r)).map((x) => [x.status, x.count]),
    );
  return {};
}
const maxExport = 5000;
function pagination(q, def, exporting) {
  const {
    page = "1",
    limit = "10",
    search = "",
    sort = def.sort,
    direction = def.sql ? "desc" : "asc",
  } = q;
  check(
    [page, limit].every(
      (x) => typeof x === "string" && /^[1-9]\d{0,5}$/.test(x),
    ) && +limit <= 100,
    "Invalid page or limit.",
  );
  check(
    typeof sort === "string" &&
      Object.hasOwn(def.columns, sort) &&
      sort !== "image" &&
      ["asc", "desc"].includes(direction),
    "Invalid sort.",
  );
  check(
    typeof search === "string" &&
      search.length <= 100 &&
      (!search || def.search),
    "Invalid search.",
  );
  return {
    sort,
    direction,
    search: search.trim(),
    limit: exporting ? maxExport + 1 : +limit,
    offset: exporting ? 0 : (page - 1) * limit,
  };
}
async function report(conn, type, q, r, exporting) {
  const def = reports[type];
  const { sort, direction, search, limit, offset } = pagination(
    q,
    def,
    exporting,
  );
  let rows, total;
  if (!def.sql) {
    const all = await series(conn, r);
    const val = (x) =>
      sort === "period" ? x.period : BigInt(String(x[sort]).replace(".", ""));
    all.sort(
      (a, b) =>
        (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) *
        (direction === "asc" ? 1 : -1),
    );
    total = all.length;
    rows = all.slice(offset, offset + limit);
  } else {
    const where = search
      ? " WHERE " +
        def.search
          .map((key) => "LOCATE(?,CAST(v." + key + " AS CHAR))>0")
          .join(" OR ")
      : "";
    const params = [
      ...args(r),
      ...(search ? def.search.map(() => search) : []),
    ];
    const source = ` FROM (${def.sql}) v${where}`;
    const ties = {
      payments: "v.method,v.paymentState",
      orders: "v.id",
      products: "v.product_id,v.name,v.image",
      categories: "v.label",
      brands: "v.label",
      customers: "v.id",
      inventory: "v.product_id",
      coupons: "v.coupon_id,v.code",
    };
    [rows] = await conn.execute(
      `SELECT v.*, COUNT(*) OVER() rowCount${source} ORDER BY v.${sort} ${direction},${ties[type]} LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    total = rows[0]?.rowCount ?? 0;
    if (!rows.length && offset)
      total = (await conn.execute("SELECT COUNT(*) n" + source, params))[0][0]
        .n;
    for (const row of rows) delete row.rowCount;
  }
  return {
    range: r,
    columns: def.columns,
    sort,
    direction,
    total,
    rows,
    summary: exporting ? {} : await summary(conn, type, r),
  };
}
function snapshotSql(version) {
  // TiDB parses only one transaction characteristic at a time.
  return /tidb/i.test(version)
    ? "START TRANSACTION WITH CONSISTENT SNAPSHOT"
    : "START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY";
}
module.exports = {
  snapshotSql,
  range,
  overview,
  activity,
  reports,
  report,
  maxExport,
  orderGroups,
};
