const router = require("express").Router();
const db = require("../config/db");
const { check } = require("../inventory");
const {
  range,
  overview,
  activity,
  reports,
  report,
  maxExport,
  snapshotSql,
} = require("../analytics");

function csvCell(value) {
  let s = String(value ?? "");
  if (/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
function exportCSV(res, type, data) {
  const { range: r, columns, total, rows } = data;
  check(
    total <= maxExport,
    "Export exceeds 5,000 rows. Narrow your filters.",
    413,
  );
  const keys = Object.keys(columns).filter(
    (key) => !["full_name", "image"].includes(key),
  );
  const lines = [
    [
      "From (IST)",
      "Through (IST)",
      "Order mode",
      "Currency",
      ...keys.map((k) => columns[k]),
    ],
  ];
  for (const row of rows)
    lines.push([r.start, r.end, r.mode, "USD", ...keys.map((k) => row[k])]);
  const body =
    lines.map((line) => line.map(csvCell).join(",")).join("\r\n") + "\r\n";
  check(
    Buffer.byteLength(body) <= 4 * 1024 * 1024,
    "Export exceeds 4 MB. Narrow your filters.",
    413,
  );
  res.set("Access-Control-Expose-Headers", "Content-Disposition");
  res
    .attachment(`${type}-${r.mode}-${r.start}-${r.end}.csv`)
    .type("text/csv")
    .send(body);
}
async function run(req, res) {
  const q = req.query,
    exporting = !req.params.type;
  const type = exporting ? q.report : req.params.type;
  const table = typeof type === "string" && Object.hasOwn(reports, type);
  check(
    table || (!exporting && ["overview", "activity"].includes(type)),
    "Invalid report.",
  );
  const allowed = ["period", "start", "end", "mode", "bucket"];
  if (table) allowed.push("search", "sort", "direction");
  if (exporting) allowed.push("report");
  else if (table) allowed.push("page", "limit");
  check(
    Object.keys(q).every((key) => allowed.includes(key)),
    "Invalid report option.",
  );
  const r = range(q);
  const conn = await db.getConnection();
  let data, zone;
  try {
    const [[session]] = await conn.query(
      "SELECT @@session.time_zone AS sessionZone, VERSION() AS serverVersion",
    );
    zone = session.sessionZone;
    await conn.query("SET SESSION time_zone = '+05:30'");
    await conn.query(snapshotSql(session.serverVersion));
    data =
      type === "overview"
        ? await overview(conn, r)
        : type === "activity"
          ? await activity(conn, r)
          : await report(conn, type, q, r, exporting);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    try {
      if (zone) await conn.query("SET SESSION time_zone = ?", [zone]);
      conn.release();
    } catch {
      conn.destroy();
    }
  }
  if (exporting) exportCSV(res, type, data);
  else res.json(data);
}
router.get("/analytics/:type", run);
router.get("/reports/export", run);
module.exports = router;
