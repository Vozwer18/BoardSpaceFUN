const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { createConnection } = require("mysql2/promise");
const { createServer } = require("../server.cjs");
const { purgeMessages } = require("../messages.cjs");
const mysqlUrl = process.env.TEST_MYSQL_URL;

test(
  "Private messages require mutual friendship, paginate and expire independently after 72 hours",
  { skip: !mysqlUrl },
  async (t) => {
    const db = await createConnection(mysqlUrl);
    const server = createServer({ mysqlUrl });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(async () => {
      await new Promise((resolve) => server.close(resolve));
      await db.end();
    });
    const base = "http://127.0.0.1:" + server.address().port + "/api/";
    async function api(cookie, route, data) {
      return fetch(base + route, {
        method: data ? "POST" : "GET",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify(data),
      });
    }
    async function signup() {
      const username = randomBytes(7).toString("hex");
      const res = await api("", "register", {
        username,
        password: randomUUID(),
      });
      assert.equal(res.status, 201);
      const { id } = await res.json();
      const cookie = res.headers.get("set-cookie").split(";")[0];
      return { username, id, call: (route, data) => api(cookie, route, data) };
    }
    const a = await signup(),
      b = await signup(),
      c = await signup();
    const toB = { username: b.username },
      toA = { username: a.username };
    const note = { ...toB, text: "  Chào bạn 🐱 <b>  " };
    assert.equal((await api("", "messages", toB)).status, 401);
    assert.equal((await a.call("message", note)).status, 403);
    await a.call("friend", { ...toB, action: "add" });
    assert.equal((await b.call("messages", toA)).status, 403);
    await b.call("friend", { ...toA, action: "accept" });
    for (const text of ["  ", "x".repeat(501), {}])
      assert.equal((await a.call("message", { ...toB, text })).status, 400);
    assert.equal((await a.call("message", note)).status, 201);
    const friend = async (p) =>
      (await (await p.call("social")).json()).friends[0];
    assert.equal((await friend(b)).unread, true);
    assert.equal((await friend(b)).preview, "Chào bạn 🐱 <b>");
    assert.equal((await friend(a)).unread, false);
    assert.equal(
      (await c.call("messages", { ...toB, sender: a.id })).status,
      403,
    );
    const read = async (args = {}) => {
      const res = await b.call("messages", { ...toA, ...args });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("set-cookie"), null);
      return res.json();
    };
    const first = (await read()).messages[0];
    assert.equal(first.text, "Chào bạn 🐱 <b>");
    assert.equal(first.mine, false);
    assert.equal((await friend(b)).unread, false);
    assert.equal(
      (await b.call("message", { ...toA, text: "Hi!" })).status,
      201,
    );
    const second = (await read({ after: first.id })).messages[0];
    assert.equal(second.mine, true);
    assert.equal((await read({ before: second.id })).messages[0].id, first.id);
    assert.equal(
      (await b.call("messages", { ...toA, before: "bad" })).status,
      400,
    );
    await db.execute(
      "UPDATE private_messages SET sent_at=NOW(3)-INTERVAL 72 HOUR WHERE message_id=?",
      [second.id],
    );
    assert.equal((await friend(a)).preview, first.text);
    assert.deepEqual((await read()).messages, [first]);
    await purgeMessages(db);
    const count = async () =>
      (
        await db.execute(
          "SELECT COUNT(*) n FROM private_messages WHERE lo=? AND hi=?",
          [a.id, b.id],
        )
      )[0][0].n;
    assert.equal(await count(), 1);
    await db.query("INSERT INTO private_messages(lo,hi,sender,body) VALUES ?", [
      Array.from({ length: 51 }, (_, i) => [a.id, b.id, a.id, String(i)]),
    ]);
    const recent = await read();
    assert.equal(recent.more, true);
    assert.equal(recent.messages.length, 50);
    const older = await read({ before: recent.messages[0].id });
    assert.deepEqual(
      older.messages.map((m) => m.text),
      [first.text, "0"],
    );
    assert.equal(older.more, false);
    await a.call("friend", { ...toB, action: "remove" });
    assert.equal((await b.call("messages", toA)).status, 403);
    assert.equal(await count(), 0);
  },
);
