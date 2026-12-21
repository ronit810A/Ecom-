const assert = require("node:assert/strict");
module.exports = function client(origin) {
  let token, expires = 0;
  const jar = new Map();
  async function send(url, method = "GET", body, expected = 200, csrf = true) {
    const headers = { Origin: origin };
    if (method !== "GET") {
      headers["Content-Type"] = "application/json";
      if (csrf) {
        if (!token || Date.now() >= expires) {
          token = (await send("auth/csrf")).csrfToken;
          expires = Date.now() + 9 * 60000;
        }
        headers["X-CSRF-Token"] = token;
      }
    }
    headers.Cookie = [...jar].map((pair) => pair.join("=")).join("; ");
    const response = await fetch(origin + "/api/" + url, {
      headers,
      method,
      body: JSON.stringify(body),
    });
    for (const entry of response.headers.getSetCookie()) {
      const [key, value] = entry.split(";")[0].split("=");
      token = undefined; // A cookie change can invalidate the session-bound token.
      jar.set(key, value);
    }
    if (expected === null)
      return { status: response.status, data: await response.json() };
    assert.equal(
      response.status,
      expected,
      method + " " + url + " returned " + response.status,
    );
    if (response.headers.get("content-type")?.startsWith("text/csv")) return response.text();
    return response.status === 204 ? null : response.json();
  }
  return send;
};
