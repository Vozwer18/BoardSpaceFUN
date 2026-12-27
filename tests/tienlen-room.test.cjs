const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");
const { WebSocket } = require("ws");
const { createServer } = require("../server.cjs");
const { createAccounts } = require("../accounts.cjs");
const { hint } = require("../tienlen-rules.js");
const mysqlUrl = process.env.TEST_MYSQL_URL;

test(
  "Tiến lên paid room: discovery, quick seat, private hands, watching, shared wallets and rematch",
  { skip: !mysqlUrl, timeout: 20000 },
  async (t) => {
    const db = await require("mysql2/promise").createConnection(mysqlUrl);
    const server = createServer({ mysqlUrl });
    const store = createAccounts(mysqlUrl);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + server.address().port;
    const clients = [];
    t.after(async () => {
      for (const c of clients) c.ws.terminate();
      await new Promise((resolve) => server.close(resolve));
      await store.close();
      await db.end();
    });
    const until = async (cb) => {
      for (let i = 0; i < 250; i++) {
        if (cb()) return;
        await delay(8);
      }
      assert.fail("Timed out waiting for room update");
    };
    async function enter(fields) {
      const username = randomBytes(6).toString("hex");
      const res = await fetch(origin + "/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: randomUUID() }),
      });
      const { id } = await res.json();
      const ws = new WebSocket(origin.replace("http", "ws") + "/game", {
        origin,
        headers: { cookie: res.headers.get("set-cookie").split(";")[0] },
      });
      const c = { ws, id, send: (msg) => ws.send(JSON.stringify(msg)) };
      clients.push(c);
      ws.on("message", (raw) => {
        const d = JSON.parse(raw);
        c[d.type] = d;
      });
      await once(ws, "open");
      c.send({ ...fields, name: username });
      await until(() => c.room);
      return c;
    }
    const a = await enter({
      type: "create",
      settings: {
        game: "tienlen",
        count: 3,
        stake: 10,
        listed: true,
        dutBa: true,
      },
    });
    const tables = async (game) =>
      (await fetch(origin + "/api/" + game + "/tables")).json();
    assert.equal((await tables("tienlen"))[0].code, a.room.code);
    assert.equal((await tables("sam")).length, 0);
    assert.equal((await tables("phom")).length, 0);
    const b = await enter({
      type: "quick",
      game: "tienlen",
      count: 3,
      practice: false,
    });
    assert.ok(b.room.settings.dutBa);
    b.send({ type: "ready" });
    await until(() => a.room.seats[1]?.ready);
    a.send({ type: "start" });
    await until(() => a.tienlen);
    const c = await enter({ type: "join", code: a.room.code });
    await until(() => c.tienlen);
    assert.ok(c.room.seats[2].watching);
    if (c.tienlen.phase === "play")
      assert.ok(c.tienlen.players.every((p) => !p.hand));
    const handId = a.tienlen.id;
    while (a.tienlen.phase === "play") {
      const { id, serial, turn, pile, opening } = a.tienlen;
      const client = clients[turn];
      await until(() => client.tienlen?.serial === serial);
      const players = client.tienlen.players;
      assert.equal(players[1 - turn].hand, undefined);
      const cards = hint(players[turn].hand, pile, opening);
      client.send({
        type: "answer",
        cards,
        id,
        serial,
        action: cards ? "play" : "pass",
      });
      await until(() => a.tienlen.serial !== serial);
      await delay(48);
    }
    await until(() => a.tienlen.phase === "done");
    const [[row]] = await db.execute(
      "SELECT summary FROM tien_len.settlements WHERE hand_id=?",
      [handId],
    );
    assert.equal(row.summary.game, "tienlen");
    assert.equal(row.summary.players.length, 2);
    await store.settle(row.summary);
    for (const p of row.summary.players) {
      const [[wallet]] = await db.execute(
        "SELECT balance FROM wallets WHERE player_id=?",
        [p.id],
      );
      assert.equal(Number(wallet.balance), 5000 + p.delta);
    }
    const winner = a.tienlen.result.winner;
    for (const client of clients) client.send({ type: "ready", id: handId });
    await until(() => a.tienlen.id !== handId);
    assert.equal(a.tienlen.players.length, 3);
    assert.equal(a.tienlen.opening, false);
    assert.equal(a.tienlen.turn, winner);
  },
);
