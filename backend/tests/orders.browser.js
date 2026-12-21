const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const sleep = require("node:timers/promises").setTimeout;
const assert = require("node:assert/strict");

// Run after building the storefront, with CHECKOUT_BROWSER pointing to Chrome.
module.exports = async function browser({
  origin,
  password,
  pid,
  conn,
  admin,
}) {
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
    const downloads = path.join(profile, "downloads");
    fs.mkdirSync(downloads);
    await call("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
    async function ev(expression) {
      const r = await call("Runtime.evaluate", {
        userGesture: true,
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
    async function login(admin, username = "alice") {
      const status = await ev(
        "(" +
          (async (admin, password, username) => {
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
                  identifier: admin ? "manager" : username,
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
          "," +
          JSON.stringify(username) +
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
    async function layouts(name) {
      for (const w of sizes) {
        await resize(w);
        await layout(name, w);
      }
    }
    async function apply(code) {
      await wait("!!document.querySelector('#cart-coupon:not(:disabled)')");
      await ev(
        "document.querySelector('#cart-coupon').value=" + JSON.stringify(code),
      );
      await click("Apply");
    }
    await wait("location.pathname==='/start'");
    await login(true);
    await go(
      "/admin/dashboard",
      "!!document.querySelector('[aria-label=Coupons]')",
    );
    await ev("document.querySelector('[aria-label=Coupons]').click()");
    await wait(has("No coupons found"));
    await click("Add Coupon");
    await wait(has("Save coupon"));
    await layouts("add coupon");
    await ev(
      "(" +
        (() => {
          const values = {
            code: "save10",
            name: "Spring offer",
            discount_value: "10",
            minimum: "30",
            starts_at: "2020-01-01T00:00",
            expires_at: "2099-01-01T00:00",
            total_limit: "10",
            customer_limit: "1",
          };
          for (const [key, value] of Object.entries(values))
            document.querySelector("[name=" + key + "]").value = value;
        }).toString() +
        ")()",
    );
    await click("Save coupon");
    await wait(has("SAVE10"));
    await layouts("coupons");
    await click("Edit");
    await wait(has("Save coupon"));
    await layouts("edit coupon");
    await ev(
      "document.querySelector('input[name=name]').value='Updated promotion'",
    );
    await click("Save coupon");
    await wait(has("Updated promotion"));
    await click("Deactivate");
    await wait(button("Activate") + "?.disabled===false");
    await click("Activate");
    await wait(button("Deactivate") + "?.disabled===false");
    await click("View details");
    await wait(has("Coupon details") + " && " + has("SAVE10"));
    await layouts("coupon details");
    await go("/start", has("Ready"));
    await ev("sessionStorage.removeItem('adminCurrentPage')");
    await admin(
      "admin/coupons",
      "POST",
      {
        code: "FLAT5",
        name: "Fixed",
        discount_type: "fixed",
        discount_value: 5,
        starts_at: "2020-01-01T00:00:00Z",
        expires_at: "2099-01-01T00:00:00Z",
        active: true,
      },
      201,
    );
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
    const manual = (stock) =>
      admin("admin/products/" + pid + "/stock", "PUT", { stock });
    const checkStock = async (n) =>
      assert.equal(
        (
          await conn.execute("SELECT stock FROM products WHERE id=?", [pid])
        )[0][0].stock,
        n,
      );
    await manual(3);
    await go(
      "/shop/product/" + pid,
      "!!document.querySelector('.product-add')",
    );
    await click("Add to cart");
    await click("Add to cart");
    await click("Add to cart");
    await wait("document.querySelector('.product-add').disabled");
    await wait("JSON.parse(localStorage.getItem('ecom-cart')).length===3");
    await checkStock(3);
    for (const w of sizes) {
      await resize(w);
      await layout("product", w);
    }
    await ev("document.querySelector('[aria-label=\"Choose currency\"]').click()");
    await wait("!!document.querySelector('[aria-label=Currency]')");
    assert.deepEqual(await ev("[...document.querySelectorAll('[aria-label=Currency] button:enabled')].map(b=>b.textContent)"), ["USD"]);
    await go("/cart", "!!document.querySelector('a[href=\"/checkout\"]')");
    await wait("document.querySelector('[aria-label^=Increase]').disabled");
    await manual(2);
    await ev("window.dispatchEvent(new Event('focus'))");
    await wait(has("reduce quantities"));
    await manual(10);
    await ev("window.dispatchEvent(new Event('focus'))");
    await wait(has("In stock (10)"));
    await apply("missing");
    await wait(has("Coupon not found"));
    await apply("flat5");
    await wait(has("FLAT5 applied"));
    await click("Remove coupon");
    await wait("!" + has("FLAT5 applied"));
    await apply("save10");
    await wait(has("SAVE10 applied") + " && " + has("$33.34"));
    await ev("document.querySelector('[aria-label^=Decrease]').click()");
    await wait(has("Minimum merchandise subtotal"));
    await ev("document.querySelector('[aria-label^=Increase]').click()");
    await wait(has("SAVE10 applied"));
    for (const w of sizes) {
      await resize(w);
      await layout("cart", w);
    }
    await ev("document.querySelector('a[href=\"/checkout\"]').click()");
    await wait(has("Place test order") + " && " + has("SAVE10 applied"));
    await click("Remove coupon");
    await wait(has("$38.90"));
    await apply("SAVE10");
    await wait(has("SAVE10 applied"));
    await ev(
      "(()=>{const s=document.querySelectorAll('.checkout-review select')[1];s.selectedIndex=2;s.dispatchEvent(new Event('change',{bubbles:true}))})()",
    );
    await wait(has("1 Example Street") + " && " + has("$35.01"));
    for (const w of sizes) {
      await resize(w);
      await layout("checkout", w);
    }
    await checkStock(10);
    await manual(0);
    await click("Place test order");
    await wait(has("insufficient stock"));
    assert.equal(
      await ev("JSON.parse(localStorage.getItem('ecom-cart')).length"),
      3,
    );
    await checkStock(0);
    await wait(has("Refresh stock"));
    await manual(10);
    await click("Refresh stock");
    await wait(has("Place test order"));
    await ev(
      "(()=>{const s=document.querySelectorAll('.checkout-review select')[1];s.selectedIndex=2;s.dispatchEvent(new Event('change',{bubbles:true}))})()",
    );
    await wait(has("1 Example Street") + " && " + has("$35.01"));
    await click("Place test order");
    await wait(has("Test order recorded") + " && " + has("Example Bag"));
    await wait("JSON.parse(localStorage.getItem('ecom-cart')).length===0");
    await checkStock(7);
    const confirmation = await ev("location.pathname");
    const [[order]] = await conn.execute("SELECT * FROM orders WHERE id=?", [
      confirmation.split("/").pop(),
    ]);
    assert.equal(order.billing_address.country, "United Kingdom");
    assert.equal(order.shipping_address.country, "India");
    assert.equal(order.total, "35.01");
    assert.equal(order.discount, "3.71");
    await wait(has("SAVE10"));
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
      await wait(has("SAVE10"));
      await layout("account", w);
    }
    await ev(
      "document.querySelector('a[href=\"" + confirmation + "\"]').click()",
    );
    await wait(
      has("Example Bag") + " && " + has("Pending") + " && " + has("SAVE10"),
    );
    await layouts("customer order details");
    await go("/start", has("Ready"));
    await login(true);
    async function testDashboard() {
      await go(
        "/admin/dashboard",
        "!!document.querySelector('[aria-label=\"Order mode\"]')",
      );
      await wait(
        "document.querySelectorAll('.metric strong')[1]?.textContent==='0'",
      );
      await ev(
        "(()=>{const s=document.querySelector('[aria-label=\"Order mode\"]');s.value='test';s.dispatchEvent(new Event('change',{bubbles:true}))})()",
      );
      await wait(has(order.order_number));
    }
    await testDashboard();
    await wait(
      "document.querySelectorAll('.metric strong')[1]?.textContent==='3'",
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
      await wait(has("SAVE10"));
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
    const productPath = "/shop/product/" + pid;
    await go(productPath, has("In stock (7)"));
    await click("Add to cart");
    await click("Add to cart");
    await wait("JSON.parse(localStorage.getItem('ecom-cart')).length===2");
    Object.assign(process.env,{ENABLE_TEST_PAYMENTS:"true",PAYMENT_MODE:"test",PAYMENT_CURRENCY:"USD",PAYMENT_PROVIDER:"mock"});
    await go("/checkout", has("Place test order"));
    await choose("Test payment method","online");
    await wait(has("reserved for 15 minutes"));
    await click("Place test order");
    await wait(has("Test order recorded") + " && " + has("Example Bag"));
    await checkStock(5);
    await wait(has("Cancel test order"));
    for(const w of sizes){await resize(w);await layout("online payment",w)}
    const secondId = await ev("location.pathname.split('/').pop()");
    const [attempt] = await admin("admin/payments?order=" + secondId);
    const simulate = "admin/payments/" + attempt.id + "/simulate";
    await admin(simulate, "POST", { status: "Processing" });
    await admin(simulate, "POST", { status: "Refunded" }, 409);
    await click("Refresh payment");
    await wait(has("Processing · USD"));
    await ev(
      "history.pushState({},''," +
        JSON.stringify(productPath) +
        ");window.dispatchEvent(new PopStateEvent('popstate'))",
    );
    await wait(has("Low stock (5)"));
    await go("/start", has("Ready"));
    await login(true);
    await ev("sessionStorage.removeItem('adminCurrentPage')");
    await testDashboard();
    await wait(
      "document.querySelectorAll('.metric strong')[1]?.textContent==='4'",
    );
    async function section(label) {
      await ev(
        "document.querySelector('[aria-label=" +
          JSON.stringify(label) +
          "]').click()",
      );
    }
    async function inventory(n) {
      await section("Inventory");
      await wait(
        "document.querySelector('.catalog tbody td.warning')?.textContent==='" +
          n +
          "' || [...document.querySelectorAll('.catalog tbody td')].some(td=>td.textContent==='" +
          n +
          "')",
      );
      await checkStock(n);
    }
    async function choose(label, value) {
      await ev(
        "(" +
          ((label, value) => {
            const field = document.querySelector(
              'select[aria-label="' + label + '"]',
            );
            field.value = value;
            field.dispatchEvent(new Event("change", { bubbles: true }));
          }).toString() +
          ")(" +
          JSON.stringify(label) +
          "," +
          JSON.stringify(value) +
          ")",
      );
    }
    await ev(
      "window.sawLoading=false; new MutationObserver(()=>{if(document.body.innerText.includes('Loading analytics'))window.sawLoading=true}).observe(document.body,{childList:true,subtree:true})",
    );
    await section("Sales Reports");
    await wait(
      has("Real orders only.") + " && " + has("No orders in this period."),
    );
    assert.equal(await ev("window.sawLoading"), true);
    await choose("Order mode", "test");
    await wait(has("Test orders only.") + " && " + has("Export CSV"));
    await wait(
      "!!document.querySelector('.plot svg') && !!document.querySelector('.ring svg') && document.querySelectorAll('.metric').length===4",
    );
    await layouts("sales reports, metrics and charts");
    for (const [kind, text] of Object.entries({
      products: "Product snapshot",
      categories: "Current assignment",
      brands: "Current assignment",
      customers: "Paid spending",
      inventory: "Manual edits",
      coupons: "Code at checkout",
      orders: "Created (IST)",
      payments: "Net simulated USD",
      revenue: "Gross merchandise",
    })) {
      await choose("Report", kind);
      await wait(
        "!!document.querySelector('select[aria-label=\"Sort by\"]') && " +
          has(text),
      );
      await layouts(kind + " report");
      if (kind === "payments") {
        await click("Export CSV");
        let file;
        for (let i = 0; i < 100 && !file; i++) {
          await sleep(100);
          file = fs.readdirSync(downloads).find((name) => name.endsWith(".csv"));
        }
        assert.ok(file, "Payment CSV downloaded");
        const csv = fs.readFileSync(path.join(downloads, file), "utf8");
        assert.match(csv, /"Net simulated USD"/);
        assert.match(csv, /"test","USD","Online Test","Processing"/);
        await ev("[...document.querySelectorAll('summary')].find(s=>s.innerText.includes('Payment discrepancies')).click()");
        await wait(has("Conflicting state"));
        await layouts("payment discrepancies");
        console.log("Browser payment CSV verified");
      }
    }
    await choose("Reporting period", "custom");
    await wait(has("Apply dates"));
    await layouts("custom date controls");
    await ev("document.querySelector('[name=start]').value='2020-01-01';document.querySelector('[name=end]').value='2020-01-01'");
    await click("Apply dates");
    await wait(has("No orders in this period."));
    await ev(
      "document.querySelector('[name=start]').value='2026-02-02';document.querySelector('[name=end]').value='2026-01-01'",
    );
    await click("Apply dates");
    await wait(has("Choose between"));
    await choose("Reporting period", "7d");
    await wait(has("Export CSV"));
    assert.equal(
      await ev("document.querySelector('[aria-label=Report]').value"),
      "revenue",
    );
    await click("Refresh");
    await inventory(5);
    await wait(has("Low stock"));
    for (const w of sizes) {
      await resize(w);
      await layout("inventory", w);
    }
    await section("All Products");
    await wait(
      "document.querySelector('.catalog tbody td.warning')?.textContent==='5'",
    );
    for (const [target, remaining] of [
      [order.id, 8],
      [secondId, 10],
    ]) {
      await section("Orders");
      const number = (
        await conn.execute("SELECT order_number FROM orders WHERE id=?", [
          target,
        ])
      )[0][0].order_number;
      await wait(has(number));
      await ev(
        "[...document.querySelectorAll('tbody tr')].find(tr=>tr.innerText.includes(" +
          JSON.stringify(number) +
          ")).querySelector('button').click()",
      );
      if(target===secondId){
        await wait(has("Test Paid"));
        await layouts("admin pending payment");
        await click("Test Paid");
        await wait(has("Test Refunded"));
        await layouts("admin paid payment");
        await ev("[...document.querySelectorAll('summary')].find(s=>s.innerText.includes('Test refunds')).click()");
        await layouts("custom refund form");
        await ev("document.querySelector('[name=amount]').value='0.01';document.querySelector('[name=reason]').value='Browser refund'");
        await click("Simulate refund");
        await wait(has("Partially Refunded"));
        await ev("[...document.querySelectorAll('summary')].find(s=>s.innerText.includes('Test refunds')).click()");
        await wait(has("Browser refund"));
        await layouts("refund history");
        await click("Test Refunded");
        await wait(has("Refunded") + " && !" + has("Test Refunded"));
        await layouts("admin refunded payment");
      }
      await click("Simulate Cancelled");
      await wait(has("Cancelled") + " && !" + has("Simulate Cancelled"));
      await inventory(remaining);
    }
    await section("Dashboard");
    await wait(has("Real orders only."));
    await choose("Order mode", "test");
    await wait(
      "document.querySelector('.ring-key')?.innerText.includes('Cancelled') && [...document.querySelectorAll('.ring-key div')].some(x=>x.innerText.includes('Cancelled') && x.innerText.includes('3 (75%)'))",
    );
    await inventory(10);
    async function adjust(n) {
      await click("Update Stock");
      await wait("!!document.querySelector('.modal input[type=number]')");
      await ev(
        "(()=>{const input=document.querySelector('.modal input[type=number]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'" +
          n +
          "');input.dispatchEvent(new Event('input',{bubbles:true}));})()",
      );
      await ev("document.querySelector('.modal .actions .primary').click()");
      await wait(
        "!document.querySelector('.modal') && document.querySelector('.catalog tbody td:nth-child(5)')?.textContent==='" +
          n +
          "'",
      );
      await checkStock(n);
    }
    const counts = () =>
      ev(
        "[...document.querySelectorAll('button .panel h3')].map(h=>Number(h.textContent))",
      );
    // Check storage notifications in a separate storefront tab, without a reload.
    await call("Runtime.evaluate", {
      expression:
        "window.stockTab=window.open(" +
        JSON.stringify(productPath) +
        ",'stock-check');void 0",
      userGesture: true,
    });
    const tabHas = (value) =>
      "window.stockTab?.document.body?.innerText.includes(" +
      JSON.stringify(value) +
      ")";
    await wait(tabHas("In stock (10)"));
    await adjust(0);
    await wait(tabHas("Out of stock"));
    assert.deepEqual(await counts(), [1, 0, 0, 1, 0]);
    await adjust(5);
    await wait(tabHas("Low stock (5)"));
    assert.deepEqual(await counts(), [1, 0, 1, 0, 5]);
    await adjust(10);
    await wait(tabHas("In stock (10)"));
    await ev("window.stockTab.close()");
    assert.deepEqual(await counts(), [1, 1, 0, 0, 10]);
    const more = [];
    for (let i = 0; i < 8; i++)
      more.push(
        (
          await admin(
            "admin/products",
            "POST",
            {
              name: "Extra " + i,
              price: 2,
              stock: 0,
              brand: "Studio",
              category: "Accessories",
            },
            201,
          )
        ).id,
      );
    await ev("window.dispatchEvent(new Event('focus'))");
    await wait("document.querySelectorAll('.catalog tbody tr').length===8");
    await ev("document.querySelector('[aria-label=\"Next page\"]').click()");
    await wait("document.querySelectorAll('.catalog tbody tr').length===1");
    await ev(
      "(()=>{const s=document.querySelector('select[aria-label=Stock]');s.value='Out of stock';s.dispatchEvent(new Event('change',{bubbles:true}))})()",
    );
    await wait(
      "document.querySelectorAll('.catalog tbody tr').length===8 && !" +
        has("Example Bag"),
    );
    for (const extra of more)
      await admin("admin/products/" + extra, "DELETE", {});
    await go("/start", has("Ready"));
    await login(false);
    await go(productPath, has("In stock (10)"));
    await click("Add to cart");
    await wait("JSON.parse(localStorage.getItem('ecom-cart')).length===1");
    await go("/cart", has("Using a promo code?"));
    await apply("FLAT5");
    await wait(has("FLAT5 applied"));
    await go("/start", has("Ready"));
    await login(false, "bobby");
    await go("/cart", has("Using a promo code?"));
    assert.equal(await ev("document.querySelector('#cart-coupon').value"), "");
    assert.equal(await ev(has("Remove coupon")), false);
    console.log("Customer coupon isolation OK");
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
