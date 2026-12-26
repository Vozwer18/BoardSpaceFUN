const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter, once } = require("node:events");
const { randomBytes } = require("node:crypto");
const { createRooms } = require("../rooms.cjs");
const { createServer } = require("../server.cjs");
const { WebSocket } = require("ws");
const mysql = require("mysql2/promise");

const settings = {
  game: "phom",
  practice: true,
  count: 4,
  stake: 10,
  listed: true,
};
const idle = 30 * 60 * 1000;

function table(t) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
  const rooms = createRooms();
  t.after(() => rooms.close());
  function open(message) {
    const ws = new EventEmitter();
    ws.readyState = 1;
    ws.send = (raw) => {
      const msg = JSON.parse(raw);
      ws[msg.type] = msg;
    };
    ws.close = (code) => {
      ws.readyState = 3;
      ws.closed = code;
      ws.emit("close");
    };
    rooms.connect(ws);
    ws.act = (body) => ws.emit("message", JSON.stringify(body));
    ws.act({ name: "A", ...message });
    return ws;
  }
  const host = open({ type: "create", settings });
  const { code, token } = host.welcome;
  return { host, open, code, token, rooms };
}

test("Closing a tab preserves a lobby seat until exactly 30 minutes from last input", (t) => {
  const { host, open, code, token } = table(t);
  host.act({ type: "move", slot: 2 });
  host.act({ type: "bot", slot: 0 });
  t.mock.timers.tick(10000);
  host.close(1001);
  t.mock.timers.tick(idle - 11000);
  const back = open({ type: "resume", code, token });
  assert.equal(back.room.self, 2);
  assert.equal(back.room.host, 2);
  assert.equal(back.room.seats[0].bot, true);
  assert.equal(back.welcome.remaining, 1000);
  back.close(1001);
  t.mock.timers.tick(1000);
  assert.equal(open({ type: "resume", code, token }).closed, 4004);
});
test("An open socket and lobby updates do not prolong inactivity. Real input resets it", (t) => {
  const { host, open, code, token } = table(t);
  const other = open({ type: "join", code });
  t.mock.timers.tick(idle - 1);
  other.act({ type: "activity" });
  other.act({ type: "ready" });
  t.mock.timers.tick(1);
  assert.equal(host.closed, 4015);
  assert.equal(other.room.seats[0], null);
  assert.equal(other.room.host, 1);
  assert.equal(open({ type: "resume", code, token }).closed, 4004);
  t.mock.timers.tick(idle - 2);
  assert.equal(other.readyState, 1);
  t.mock.timers.tick(1);
  assert.equal(other.closed, 4015);
});
test("A new guest tab can request a handoff without stealing or duplicating a seat", (t) => {
  const { host, open, code, token } = table(t);
  const resume = { type: "resume", code, token };
  assert.equal(open({ ...resume, passive: true }).closed, 4009);
  assert.equal(host.readyState, 1);
  const other = open(resume);
  assert.equal(host.closed, 4009);
  assert.equal(other.room.self, host.room.self);
  assert.equal(other.room.seats.filter(Boolean).length, 1);
});

test("Only the correct guest token restores a private Phỏm hand. Leaving cancels recovery", (t) => {
  const { host, open, code, token } = table(t);
  for (const slot of [1, 2, 3]) host.act({ type: "bot", slot });
  host.act({ type: "start" });
  const original = host.phom;
  host.close(1001);
  assert.equal(open({ type: "recover", code }).closed, 4004);
  assert.equal(open({ type: "resume", code, token: "wrong" }).closed, 4004);
  const back = open({ type: "resume", code, token });
  assert.equal(back.phom.id, original.id);
  assert.deepEqual(back.phom.players[0].hand, original.players[0].hand);
  if (!original.result) assert.equal(back.phom.players[1].hand, undefined);
  back.act({ type: "leave" });
  assert.equal(open({ type: "resume", code, token }).closed, 4004);
});

const mysqlUrl = process.env.TEST_MYSQL_URL;
test(
  "Session idle window, recovery by authenticated account and immediate logout",
  { skip: !mysqlUrl, timeout: 12000 },
  async (t) => {
    const db = await mysql.createConnection(mysqlUrl);
    const server = createServer({ mysqlUrl });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + server.address().port;
    const sockets = [];
    t.after(async () => {
      sockets.forEach((ws) => ws.terminate());
      await new Promise((resolve) => server.close(resolve));
      await db.end();
    });
    const request = (name, cookie = "", data) =>
      fetch(origin + "/api/" + name, {
        headers: { cookie, "content-type": "application/json" },
        method: data ? "POST" : "GET",
        body: JSON.stringify(data),
      });
    async function register() {
      const credentials = {
        username: randomBytes(7).toString("hex"),
        password: randomBytes(8).toString("hex"),
      };
      const response = await request("register", "", credentials);
      const header = response.headers.get("set-cookie");
      assert.match(header, /Max-Age=1800(?:;|$)/);
      return {
        cookie: header.split(";")[0],
        id: (await response.json()).id,
        credentials,
      };
    }
    const a = await register(),
      b = await register();
    const session = () => request("session", a.cookie);
    const setTime = (seconds) =>
      db.execute(
        "UPDATE account_sessions SET expires_at=TIMESTAMPADD(SECOND,?,NOW()) WHERE player_id=?",
        [seconds, a.id],
      );
    await setTime(120);
    await request("social", a.cookie);
    const ttl = Number((await session()).headers.get("X-Session-Ms"));
    assert(ttl > 0 && ttl <= 120000);
    const refresh = await request("activity", a.cookie, {});
    assert.equal(refresh.status, 200);
    assert.match(refresh.headers.get("set-cookie"), /Max-Age=1800/);
    assert(Number((await session()).headers.get("X-Session-Ms")) > 1795000);
    async function open(cookie, body) {
      const ws = new WebSocket(origin.replace("http", "ws") + "/game", {
        origin,
        headers: { cookie },
      });
      sockets.push(ws);
      const result = new Promise((resolve) => {
        ws.on("message", (raw) => {
          const msg = JSON.parse(raw);
          if (msg.type === "room") resolve({ ws, ...msg });
        });
        ws.on("close", (closed) => resolve({ closed }));
      });
      await once(ws, "open");
      ws.send(JSON.stringify(body));
      return result;
    }
    const first = await open(a.cookie, {
      type: "create",
      name: "An",
      settings,
    });
    assert.equal((await session()).headers.get("X-Active-Room"), first.code);
    first.ws.close();
    await once(first.ws, "close");
    assert.equal((await session()).headers.get("X-Resume-Room"), first.code);
    const recover = { type: "recover", code: first.code };
    assert.equal((await open(b.cookie, recover)).closed, 4004);
    const login = await request("login", a.cookie, a.credentials);
    assert.equal(login.headers.get("X-Resume-Room"), first.code);
    assert.equal(await (await session()).json(), null);
    a.cookie = login.headers.get("set-cookie").split(";")[0];
    const restored = await open(a.cookie, recover);
    assert.equal(restored.self, first.self);
    const closed = once(restored.ws, "close");
    await request("logout", a.cookie, {});
    assert.equal((await closed)[0], 4015);
    assert.equal(await (await session()).json(), null);
    assert.equal((await open(a.cookie, recover)).closed, 4004);
    await db.execute(
      "UPDATE account_sessions SET expires_at=NOW()-INTERVAL 1 SECOND WHERE player_id=?",
      [b.id],
    );
    assert.equal((await request("activity", b.cookie, {})).status, 401);
    assert.equal((await request("social", b.cookie)).status, 401);
    assert.equal(await (await request("session", b.cookie)).json(), null);
  },
);
