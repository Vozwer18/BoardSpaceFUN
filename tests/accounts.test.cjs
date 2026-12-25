const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const { createServer } = require("../server.cjs");

test(
  "Concurrent signup, session revocation and profile persistence",
  {
    skip: !process.env.TEST_MYSQL_URL,
  },
  async (t) => {
    const server = createServer({ mysqlUrl: process.env.TEST_MYSQL_URL });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const base = "http://127.0.0.1:" + server.address().port + "/api/";
    const credentials = {
      username: randomBytes(8).toString("hex"),
      password: randomBytes(16).toString("hex"),
    };
    const post = (endpoint, data, cookie = "") =>
      fetch(base + endpoint, {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json", cookie },
      });
    const cookieOf = (res) => res.headers.get("set-cookie").split(";")[0];
    const session = async (cookie) =>
      (await fetch(base + "session", { headers: { cookie } })).json();
    const results = await Promise.all([
      post("register", credentials),
      post("register", credentials),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    const created = results.find((r) => r.status === 201);
    assert.match(created.headers.get("set-cookie"), /HttpOnly/);
    const cookie = cookieOf(created);
    const profile = await session(cookie);
    assert.deepEqual(Object.keys(profile).sort(), [
      "avatar",
      "id",
      "name",
      "username",
    ]);
    assert.equal(
      (await post("profile", { name: "An", avatar: 7 }, cookie)).status,
      200,
    );
    await post("logout", {}, cookie);
    assert.equal(await session(cookie), null);
    assert.equal(
      (await post("login", { ...credentials, password: "wrong_password" }))
        .status,
      401,
    );
    const login = await post("login", credentials);
    assert.equal(login.status, 200);
    assert.deepEqual(await session(cookieOf(login)), {
      ...profile,
      name: "An",
      avatar: 7,
    });
  },
);
