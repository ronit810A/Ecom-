const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const sleep = require("node:timers/promises").setTimeout;
const assert = require("node:assert/strict");

// Run after building the storefront, with CHECKOUT_BROWSER pointing to Chrome.
module.exports = async function browser({ origin, password, pid, conn }) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "checkout-browser-"));
  const chrome = spawn(
    process.env.CHECKOUT_BROWSER,
    [
      "--headless",
      "--no-first-run",
      "--disable-background-networking",
      "--user-data-dir=" + profile,
      "--remote-debugging-port=0",
      origin + "/start",
    ],
    { windowsHide: true, stdio: "ignore" },
  );
  let ws;
  try {
    const file = path.join(profile, "DevToolsActivePort");
    for (let i = 0; i < 100 && !fs.existsSync(file); i++) await sleep(100);
    const port = parseInt(fs.readFileSync(file, "utf8"));
    const pages = await (
      await fetch("http://127.0.0.1:" + port + "/json/list")
    ).json();
    ws = new WebSocket(
      pages.find((p) => p.type === "page").webSocketDebuggerUrl,
    );
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    let seq = 0;
    const queue = new Map();
    function call(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = ++seq;
        queue.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.method === "Page.javascriptDialogOpening")
        call("Page.handleJavaScriptDialog", { accept: true });
      if (queue.has(m.id)) {
        const q = queue.get(m.id);
        queue.delete(m.id);
        if (m.error) q.reject(Error("CDP command failed"));
        else q.resolve(m.result);
      }
    };
    await call("Page.enable");
    async function ev(expression) {
      const r = await call("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (r.exceptionDetails)
        throw Error(
          "Browser evaluation " + r.exceptionDetails.exception?.className,
        );
      return r.result.value;
    }
    async function wait(expr) {
      for (let i = 0; i < 100; i++) {
        try {
          if (await ev(expr)) return;
        } catch {
          /* navigation */
        }
        await sleep(75);
      }
      throw Error(
        "Timeout waiting for " +
          expr +
          " at " +
          (await ev("location.pathname")),
      );
    }
    const has = (text) =>
      "document.body.innerText.includes(" + JSON.stringify(text) + ")";
    const button = (text) =>
      "[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===" +
      JSON.stringify(text) +
      ")";
    async function click(text) {
      await wait(button(text) + "?.disabled===false");
      await ev(button(text) + ".click()");
    }
    async function go(url, condition) {
      await call("Page.navigate", { url: origin + url });
      await sleep(150);
      await wait(
        "location.pathname===" +
          JSON.stringify(url) +
          " && (" +
          condition +
          ")",
      );
    }
    async function login(admin) {
      const status = await ev(
        "(" +
          (async (admin, password) => {
            const csrf = await (await fetch("/api/auth/csrf")).json();
            const result = await fetch(
              "/api/auth/" + (admin ? "admin/" : "") + "login",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "X-CSRF-Token": csrf.csrfToken,
                },
                body: JSON.stringify({
                  identifier: admin ? "manager" : "alice",
                  password,
                }),
              },
            );
            return result.status;
          }).toString() +
          ")(" +
          admin +
          "," +
          JSON.stringify(password) +
          ")",
      );
      assert.equal(status, 200);
    }
    async function layout(name, width) {
      await sleep(250);
      const [inner, doc, body] = await ev(
        "[innerWidth,document.documentElement.scrollWidth,document.body.scrollWidth]",
      );
      assert.equal(inner, width);
      assert.ok(
        doc <= width && body <= width,
        name + " viewport " + width + " overflow " + doc + "/" + body,
      );
      console.log(name, width, "OK");
    }
    const sizes = [320, 375, 425, 768, 1366];
    const resize = (width) =>
      call("Emulation.setDeviceMetricsOverride", {
        width,
        height: 850,
        mobile: width < 900,
        deviceScaleFactor: 1,
      });
    await wait("location.pathname==='/start'");
    await login(false);
    await go("/account", has("Add address"));
    await resize(320);
    await click("Add address");
    await wait(has("Save address"));
    await layout("address form", 320);
    await ev(
      "(" +
        (() => {
          const values = {
            fullName: "Test Alice",
            phone: "1234567890",
            line1: "Temporary Lane",
            city: "London",
            state: "London",
            postalCode: "SW1A 1AA",
            country: "United Kingdom",
          };
          for (const [name, value] of Object.entries(values))
            document.querySelector("input[name=" + name + "]").value = value;
        }).toString() +
        ")()",
    );
    await click("Save address");
    await wait(has("Temporary Lane"));
    const row =
      "[...document.querySelectorAll('address')].find(a=>a.innerText.includes('Temporary Lane')).parentElement";
    await ev(row + ".querySelectorAll('button')[1].click()");
    await wait(
      "document.querySelector('address')?.innerText.includes('Temporary Lane')",
    );
    await click("Edit");
    await ev(
      "document.querySelector('input[name=line1]').value='Temporary Lane East'",
    );
    await click("Save address");
    await wait(has("Temporary Lane East"));
    await click("Delete");
    await wait("!" + has("Temporary Lane") + " && " + has("Make default"));
    await click("Make default");
    await wait(
      "document.querySelector('address')?.innerText.includes('2 Example Street')",
    );
    await go(
      "/shop/product/" + pid,
      "!!document.querySelector('.product-add')",
    );
    await click("Add to cart");
    await wait("JSON.parse(localStorage.getItem('ecom-cart')).length===1");
    await go("/cart", "!!document.querySelector('a[href=\"/checkout\"]')");
    await ev("document.querySelector('a[href=\"/checkout\"]').click()");
    await wait(has("Place test order"));
    await ev(
      "(()=>{const s=document.querySelectorAll('.checkout-review select')[1];s.selectedIndex=2;s.dispatchEvent(new Event('change',{bubbles:true}))})()",
    );
    await wait(has("1 Example Street") + " && " + has("$12.97"));
    for (const w of sizes) {
      await resize(w);
      await layout("checkout", w);
    }
    await conn.query("UPDATE products SET stock=0");
    await click("Place test order");
    await wait(has("insufficient stock"));
    assert.equal(
      await ev("JSON.parse(localStorage.getItem('ecom-cart')).length"),
      1,
    );
    await conn.query("UPDATE products SET stock=5");
    await click("Refresh review");
    await click("Place test order");
    await wait(has("Test order recorded") + " && " + has("Example Bag"));
    await wait("JSON.parse(localStorage.getItem('ecom-cart')).length===0");
    const confirmation = await ev("location.pathname");
    const [[order]] = await conn.execute("SELECT * FROM orders WHERE id=?", [
      confirmation.split("/").pop(),
    ]);
    assert.equal(order.billing_address.country, "United Kingdom");
    assert.equal(order.shipping_address.country, "India");
    assert.equal(order.total, "12.97");
    for (const w of sizes) {
      await resize(w);
      await layout("confirmation", w);
    }
    await go(
      "/account",
      has(order.order_number) + " && " + has("Make default"),
    );
    for (const w of sizes) {
      await resize(w);
      await layout("account", w);
    }
    await ev(
      "document.querySelector('a[href=\"" + confirmation + "\"]').click()",
    );
    await wait(has("Example Bag") + " && " + has("Pending"));
    await go("/start", has("Ready"));
    await login(true);
    await go(
      "/admin/dashboard",
      "document.querySelectorAll('.metric strong')[1]?.textContent==='3' && " +
        has(order.order_number),
    );
    for (const w of sizes) {
      await resize(w);
      await layout("dashboard", w);
    }
    await click("View order");
    await wait(has("Simulate Confirmed"));
    await click("Simulate Confirmed");
    await wait(has("Simulate Processing"));
    await click("Back to orders");
    await ev("document.querySelector('[aria-label=Orders]').click()");
    await wait(
      "!!document.querySelector('[aria-label=\"Search orders\"]') && " +
        has(order.order_number),
    );
    for (const w of sizes) {
      await resize(w);
      await layout("admin orders", w);
    }
    await click("View order");
    await wait(has("Simulate Processing"));
    for (const w of sizes) {
      await resize(w);
      await layout("admin details", w);
    }
    await ev("document.querySelector('[aria-label=Customers]').click()");
    await wait(has("Test alice"));
    await ev(
      "[...document.querySelectorAll('tbody tr')].find(tr=>tr.innerText.includes('Test alice')).querySelector('button').click()",
    );
    await wait(
      has("Total orders 3") +
        " && " +
        has(order.order_number) +
        " && " +
        has("Paid spending $0.00"),
    );
    for (const w of sizes) {
      await resize(w);
      await layout("customer details", w);
    }
    await go("/start", has("Ready"));
    await login(false);
    await go("/account", has("Confirmed") + " && " + has(order.order_number));
    console.log(
      "Cart failure/success, addresses, confirmation, order history and admin synchronization OK",
    );
  } finally {
    if (ws?.readyState === 1) {
      ws.send(JSON.stringify({ id: 99999, method: "Browser.close" }));
      await sleep(600);
      ws.close();
    }
    if (chrome.exitCode === null) chrome.kill();
    if (
      path.dirname(profile) === path.resolve(os.tmpdir()) &&
      path.basename(profile).startsWith("checkout-browser-")
    ) {
      fs.rmSync(profile, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 200,
      });
    }
  }
};
