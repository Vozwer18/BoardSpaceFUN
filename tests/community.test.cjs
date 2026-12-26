const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const mysql = require("mysql2/promise");
const { WebSocket } = require("ws");
const { createServer } = require("../server.cjs");
const { createAccounts } = require("../accounts.cjs");
const mysqlUrl = process.env.TEST_MYSQL_URL;
test(
  "Wallet credits, concurrent gift caps, friendship and cross-game invitations",
  { skip: !mysqlUrl, timeout: 20000 },
  async (t) => {
    const db = await mysql.createConnection(mysqlUrl);
    const server = createServer({ mysqlUrl });
    const accounts = createAccounts(mysqlUrl);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = "http://127.0.0.1:" + server.address().port;
    const sockets = [];
    const id = () => randomBytes(7).toString("hex").toUpperCase();
    const limited = id(),
      unlimited = id(),
      expired = id();
    t.after(async () => {
      for (const ws of sockets) ws.terminate();
      await new Promise((resolve) => server.close(resolve));
      await accounts.close();
      await db.execute("DELETE FROM gift_codes WHERE code IN (?,?,?)", [
        limited,
        unlimited,
        expired,
      ]);
      await db.end();
    });
    await db.execute(
      "INSERT INTO gift_codes(code,amount,per_account,total_limit,expires_utc) VALUES (?,1000000,2,20,UTC_TIMESTAMP()+INTERVAL 1 DAY),(?,1000000,NULL,NULL,NULL),(?,2000000,2,20,UTC_TIMESTAMP())",
      [limited, unlimited, expired],
    );
    async function signup() {
      const username = id(),
        password = randomUUID();
      let cookie = "";
      async function api(route, data) {
        const response = await fetch(base + "/api/" + route, {
          method: data ? "POST" : "GET",
          headers: { cookie, "content-type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.headers.has("set-cookie"))
          cookie = response.headers.get("set-cookie").split(";")[0];
        return response.json();
      }
      const profile = await api("register", { username, password });
      assert.ok(profile.id);
      return {
        api,
        username,
        playerId: profile.id,
        get cookie() {
          return cookie;
        },
        login: () => api("login", { username, password }),
      };
    }
    const a = await signup(),
      b = await signup();
    const wallet = async (p) => (await p.api("social")).balance;
    assert.equal(await wallet(a), 5000);
    const redeem = (p, code) => p.api("gift", { code });
    const claims = await Promise.all(
      Array.from({ length: 5 }, () => redeem(a, limited)),
    );
    assert.equal(
      claims.filter((c) => c.amount).length,
      2,
      JSON.stringify(claims),
    );
    assert.equal(claims.filter((c) => c.error === "claimed").length, 3);
    for (let k = 0; k < 3; k++)
      assert.equal((await redeem(a, unlimited)).amount, 1000000);
    assert.equal((await redeem(a, expired)).error, "ended");
    await a.login();
    assert.equal(await wallet(a), 5010000);
    await a.login();
    assert.equal(await wallet(a), 5010000);
    await db.execute("UPDATE gift_codes SET redeemed=19 WHERE code=?", [
      limited,
    ]);
    const race = await Promise.all([redeem(b, limited), redeem(b, limited)]);
    assert.equal(race.filter((c) => c.error === "exhausted").length, 1);
    assert.equal(await wallet(b), 1005000);
    const receipt = {
      id: randomUUID(),
      players: [
        { id: a.playerId, delta: -200 },
        { id: b.playerId, delta: 200 },
        { delta: 0 },
      ],
    };
    await Promise.all([accounts.settle(receipt), accounts.settle(receipt)]);
    assert.equal(await wallet(a), 5009800);
    assert.equal(await wallet(b), 1005200);
    await a.api("friend", { username: b.username, action: "add" });
    await a.api("friend", { username: b.username, action: "accept" });
    assert.equal((await b.api("social")).friends[0].accepted, 0);
    await b.api("friend", { username: a.username, action: "accept" });
    assert.equal((await a.api("social")).friends[0].accepted, 1);
    async function open(person, settings, join = false) {
      const ws = new WebSocket(base.replace("http", "ws") + "/game", {
        origin: base,
        headers: { cookie: person.cookie },
      });
      sockets.push(ws);
      await once(ws, "open");
      const response = new Promise((resolve) => {
        ws.once("message", (msg) => resolve(JSON.parse(msg)));
        ws.once("close", (code) => resolve({ closed: code }));
      });
      ws.send(
        JSON.stringify(
          join
            ? { type: "quick", practice: false, count: 0, name: "Quick" }
            : { type: "create", name: "Guest", settings },
        ),
      );
      return { ws, ...(await response) };
    }
    const sam = { game: "sam", stake: 50000, count: 5, listed: true };
    await accounts.settle({
      id: randomUUID(),
      players: [
        { id: b.playerId, delta: -5201 },
        { id: a.playerId, delta: 5201 },
      ],
    });
    assert.equal((await open(b, sam)).closed, 4012);
    const city = {
      map: 0,
      count: 4,
      teamSize: 1,
      cash: 5000,
      minutes: 30,
      festivalCount: 3,
      bonus: 500,
      wins: { triple: true, line: false, resort: true },
    };
    for (const settings of [city, sam]) {
      const { ws, code } = await open(a, settings);
      assert.ok(code);
      if (settings === sam) {
        assert.equal((await open(a, sam)).closed, 4011);
        assert.equal((await open(b, null, true)).closed, 4013);
      }
      assert.ok((await a.api("invite", { code, username: b.username })).ok);
      const inv = (await b.api("social")).invites.find((v) => v.code === code);
      assert.equal(inv.game, settings.game || "city");
      ws.send(JSON.stringify({ type: "leave" }));
      await once(ws, "close");
    }
    await accounts.settle({
      id: randomUUID(),
      players: [
        { id: b.playerId, delta: 1 },
        { id: a.playerId, delta: -1 },
      ],
    });
    const cheap = await open(a, sam);
    const matched = await open(b, null, true);
    assert.equal(matched.code, cheap.code);
    assert.ok(matched.code);
  },
);
