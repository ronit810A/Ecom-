const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, createHash } = require("node:crypto");
const { once } = require("node:events");
const db = require("../config/db");
const createAdmin = require("../scripts/create-admin");
const bcrypt = require("bcrypt");

test("registration, session lifecycle, CSRF and admin authorization", async t => {
    // Shadow real tables only on this dedicated connection. Never use another connection for writes.
    const connection = await db.getConnection();
    t.after(async () => {
        connection.destroy();
        await db.end();
    });
    // MySQL temporary tables cannot have foreign keys.
    for (const name of ["users", "user_sessions", "customer_addresses", "orders"]) {
        const [[definition]] = await connection.query("SHOW CREATE TABLE ??", [name]);
        const ddl = definition["Create Table"].replace(/^CREATE TABLE/, "CREATE TEMPORARY TABLE")
            .replace(/,\n\s*CONSTRAINT [^\n]+/g, "");
        assert.ok(ddl.startsWith("CREATE TEMPORARY TABLE"));
        await connection.query(ddl);
    }
    const isolated = new Proxy(connection, {
        get(target, property) {
            if (property === "release") return () => {};
            const value = target[property];
            return typeof value === "function" ? value.bind(target) : value;
        }
    });
    t.mock.method(db, "getConnection", async () => isolated);
    t.mock.method(db, "execute", isolated.execute);
    const origin = "https://shop.example.test";
    process.env.FRONTEND_ORIGINS = origin;
    process.env.NODE_ENV = "production";
    process.env.CSRF_SECRET = randomBytes(32).toString("hex");
    const app = require("../server");
    let server;
    async function start() {
        server = app.listen(0, "127.0.0.1");
        await once(server, "listening");
    }
    await start();
    t.after(() => server.close());
    const jar = new Map();
    async function send(path, body, headers = {}, method) {
        const response = await fetch("http://127.0.0.1:" + server.address().port + "/api/" + path, {
            method: method || (body ? "POST" : "GET"),
            headers: { Origin: origin, Cookie: [...jar].map(([k,v]) => k + "=" + v).join("; "),
                ...(body && { "Content-Type": "application/json" }), ...headers },
            body: body && JSON.stringify(body)
        });
        for (const entry of response.headers.getSetCookie()) {
            const [key, value] = entry.split(";")[0].split("=");
            if (value) jar.set(key, value);
            else jar.delete(key);
        }
        return response;
    }
    async function post(path, body, status) {
        const csrf = await send("auth/csrf");
        assert.equal(csrf.headers.get("Access-Control-Allow-Origin"), origin);
        assert.equal(csrf.headers.get("Access-Control-Allow-Credentials"), "true");
        const response = await send("auth/" + path, body, { "X-CSRF-Token": (await csrf.json()).csrfToken });
        assert.equal(response.status, status, path + " returned " + response.status);
        return response;
    }
    assert.equal((await send("admin/customers")).status, 401);
    const password = randomBytes(24).toString("hex");
    const input = { fullName: "Test Member", email: "member@example.org", username: "member",
        password, confirmPassword: password, consent: true };
    const login = { identifier: input.email, password, remember: true };
    assert.equal((await send("admin/me")).status, 401);
    assert.equal((await send("auth/register", input)).status, 403);
    const token = (await (await send("auth/csrf")).json()).csrfToken;
    const other = await send("auth/register", input, { Origin: "https://other.example", "X-CSRF-Token": token });
    assert.equal(other.status, 403);
    assert.equal(other.headers.has("Access-Control-Allow-Origin"), false);
    await post("register", { ...input, role: "admin" }, 400);
    await post("register", { ...input, consent: false }, 400);
    await post("register", { ...input, password: "x".repeat(73) }, 400);
    await post("register", input, 201);
    await post("register", input, 409);
    await post("register", input, 429);
    const [[user]] = await connection.query("SELECT * FROM users");
    assert.equal(user.role, "customer");
    assert.equal(bcrypt.getRounds(user.password_hash), 12);
    assert.ok(await bcrypt.compare(password, user.password_hash));
    await connection.execute("UPDATE users SET phone = ? WHERE id = ?", ["1234567890", user.id]);
    await post("login", { ...login, identifier: "1234567890" }, 401);
    await post("login", { ...login, password: randomBytes(20).toString("hex") }, 401);
    await post("admin/login", login, 401);
    const response = await post("login", login, 200);
    const cookies = response.headers.getSetCookie().find(c => c.startsWith("__Host-ecom_session="));
    for (const attr of ["HttpOnly", "SameSite=None", "Secure", "Max-Age=2592000"]) assert.ok(cookies.includes(attr));
    const session = jar.get("__Host-ecom_session");
    const [[row]] = await connection.query("SELECT token_hash FROM user_sessions");
    assert.deepEqual(row.token_hash, createHash("sha256").update(session).digest());
    await new Promise(resolve => server.close(resolve));
    await start();
    assert.equal((await (await send("auth/me")).json()).user.role, "customer");
    assert.equal((await send("admin/me")).status, 403);
    assert.equal((await send("auth/logout", {})).status, 403);
    await post("logout", {}, 204);
    assert.equal(jar.has("__Host-ecom_session"), false);
    assert.equal((await send("auth/me", null, { Cookie: "__Host-ecom_session=" + session })).status, 401);
    const normal = await post("login", { identifier: input.username, password }, 200);
    assert.equal((await send("admin/customers")).status, 403);
    assert.doesNotMatch(normal.headers.getSetCookie().find(c => c.startsWith("__Host-ecom_session=")), /Max-Age/);
    await connection.query("UPDATE user_sessions SET expires_at = UTC_TIMESTAMP()");
    assert.equal((await send("auth/me")).status, 401);
    const admin = { ...input, username: "manager", email: "manager@example.org" };
    await createAdmin(admin);
    await assert.rejects(createAdmin(admin), /already exists/);
    const adminLogin = { identifier: admin.username, password };
    await post("login", adminLogin, 401);
    await post("admin/login", adminLogin, 200);
    assert.equal((await send("admin/me")).status, 200);
    const base = "admin/customers";
    const detail = base + "/" + user.id;
    const adminPath = base + "/" + (await (await send("admin/me")).json()).user.id;
    async function change(path, status, csrf = true) {
        const headers = csrf ? { "X-CSRF-Token": (await (await send("auth/csrf")).json()).csrfToken } : {};
        return (await send(path + "/status", { status }, headers, "PATCH")).status;
    }
    const list = await (await send(base + "?limit=1")).json();
    assert.equal(list.total, 1);
    assert.equal(list.customers[0].id, user.id);
    assert.deepEqual(Object.keys(list.customers[0]).sort(), ["email","fullName","id","registeredAt","status"]);
    assert.equal((await (await send(detail)).json()).phone, "1234567890");
    for (const [query, count] of [["search=Test",1],["search=member%40",1],["search=%27%20OR%201%3D1",0],
        ["status=inactive",0],["status=active",1]]) {
        assert.equal((await (await send(base + "?" + query)).json()).total, count);
    }
    assert.equal((await (await send(base + "?page=2&limit=1")).json()).customers.length, 0);
    for (const suffix of ["/0","/abc","?limit=-1","?status=bad","?page=0"])
        assert.equal((await send(base + suffix)).status, 400);
    assert.equal((await send(adminPath)).status, 404);
    assert.equal(await change(adminPath, "inactive"), 404);
    assert.equal(await change(detail, "inactive", false), 403);
    assert.equal(await change(detail, "bad"), 400);
    const adminJar = new Map(jar);
    jar.clear();
    await post("login", login, 200);
    const oldCookie = "__Host-ecom_session=" + jar.get("__Host-ecom_session");
    function restoreAdmin() {
        jar.clear();
        for (const [key,value] of adminJar) jar.set(key,value);
    }
    restoreAdmin();
    assert.equal(await change(detail, "inactive"), 200);
    jar.clear();
    await post("login", login, 401);
    restoreAdmin();
    assert.equal(await change(detail, "active"), 200);
    assert.equal((await send("auth/me", null, { Cookie: oldCookie })).status, 401);
    jar.clear();
    await post("login", login, 200);
    restoreAdmin();
    for (const path of ["products","categories","brands"]) assert.equal((await send(path)).status, 200);
    await connection.query("UPDATE users SET is_active = 0 WHERE role = 'admin'");
    assert.equal((await send("admin/me")).status, 401);
    await connection.query("UPDATE users SET is_active = 1 WHERE role = 'admin'");
    await connection.query("UPDATE user_sessions SET last_used_at = UTC_TIMESTAMP() - INTERVAL 31 MINUTE");
    assert.equal((await send("admin/me")).status, 401);
});
