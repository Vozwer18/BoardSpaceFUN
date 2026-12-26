const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const WebSocket = require("ws");
const { createServer } = require("../server.cjs");

const settings = {
  count: 4,
  map: 1,
  cash: 5000,
  bonus: 500,
  teamSize: 1,
  festivalCount: 3,
  minutes: 30,
  wins: { line: true, triple: true, resort: true },
};
async function setup(t, options, initial = settings) {
  const server = createServer(options);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const connections = [];
  t.after(async () => {
    connections.forEach((c) => c.terminate());
    await new Promise((resolve) => server.close(resolve));
  });
  async function open(msg, path = "/game") {
    const ws = new WebSocket(origin.replace("http", "ws") + path, { origin });
    connections.push(ws);
    const queue = [];
    const effects = [];
    let wake;
    function enqueue(m) {
      if (m.type === "effect") effects.push(m);
      queue.push(m);
      wake?.();
    }
    ws.on("message", (data) => enqueue(JSON.parse(data)));
    ws.on("close", (code) => enqueue({ type: "closed", code }));
    async function next(type, predicate = () => true) {
      for (;;) {
        const index = queue.findIndex((m) => m.type === type && predicate(m));
        if (index !== -1) return queue.splice(index, 1)[0];
        await new Promise((resolve) => {
          wake = resolve;
        });
      }
    }
    await once(ws, "open");
    const send = (msg) => ws.send(JSON.stringify(msg));
    send(msg);
    return { ws, next, send, effects };
  }
  const host = await open({ type: "create", settings: initial, name: "An" });
  const { code, token } = await host.next("welcome");
  await host.next("room");
  const guest = await open({ type: "join", code, name: "Hà <test>" });
  const guestAuth = await guest.next("welcome");
  return { open, host, guest, code, token, guestAuth, origin };
}
test(
  "Only the host can manage seats and rules. Rule changes cancel readiness.",
  { timeout: 4000 },
  async (t) => {
    const { host, guest } = await setup(t);
    guest.send({ type: "bot", slot: 2 });
    assert.equal((await guest.next("error")).reason, "invalid");
    host.send({ type: "bot", slot: 2 });
    const lobby = await guest.next("room", (r) => r.seats[2]?.bot);
    assert.ok(lobby.seats.every((p) => !p || !("token" in p)));
    guest.send({ type: "ready" });
    await host.next("room", (r) => r.seats[1].ready);
    host.send({ type: "rules", settings: { ...settings, bonus: 700 } });
    assert.equal(
      (await guest.next("room", (r) => r.settings.bonus === 700)).seats[1]
        .ready,
      false,
    );
    host.send({ type: "start" });
    assert.equal((await host.next("error")).reason, "ready");
    host.send({ type: "leave" });
    await guest.next("room", (r) => r.host === 1 && !r.seats[0]);
    guest.send({ type: "bot", slot: 2 });
    await guest.next("room", (r) => r.host === 1 && !r.seats[2]);
  },
);
test(
  "Authoritative prompts, loan bounds, dice and reload in a sparse room",
  { timeout: 6000 },
  async (t) => {
    const { open, host, guest, code, token } = await setup(t);
    guest.send({ type: "move", slot: 3 });
    guest.send({ type: "ready" });
    await host.next("room", (r) => r.seats[3]?.ready);
    host.send({ type: "start" });
    const state = await guest.next("state");
    const other = await host.next("state");
    assert.deepEqual(state, other);
    assert.equal(state.tiles.filter((c) => c.festival).length, 3);
    assert.equal(state.players[1].name, "Hà &lt;test>");
    const { question: q, id } = state;
    const [active, waiting] = q.player === 0 ? [host, guest] : [guest, host];
    assert.ok(
      active.effects.some((m) => m.key === "ting" && m.player === q.player),
    );
    assert.ok(!waiting.effects.some((m) => m.key === "ting"));
    const answer = { type: "answer", id, serial: q.serial, index: 1 };
    waiting.send(answer);
    assert.equal((await waiting.next("error")).reason, "invalid");
    active.send(answer);
    const loan = await active.next("state", (s) => s.question?.loan);
    active.send(answer);
    assert.equal((await active.next("error")).reason, "invalid");
    const confirm = { ...answer, index: 0, serial: loan.question.serial };
    active.send({ ...confirm, amount: 121 });
    assert.equal((await active.next("error")).reason, "invalid");
    active.send({ ...confirm, amount: 120 });
    const after = await active.next(
      "state",
      (s) => s.question?.serial > confirm.serial,
    );
    assert.equal(after.players[after.turn].cash, 5120);
    active.send({ ...confirm, serial: after.question.serial });
    const rolled = await waiting.next("state", (s) => s.rolling);
    assert.ok(
      active.effects.some((m) => m.key === "coins" && m.player === q.player),
    );
    assert.ok(!waiting.effects.some((m) => m.key === "coins"));
    assert.deepEqual(
      rolled.dice,
      (await active.next("state", (s) => s.rolling)).dice,
    );
    host.ws.terminate();
    await guest.next("room", (r) => r.playing && !r.seats[0].connected);
    const resumed = await open({ type: "resume", code, token });
    const restored = await resumed.next("state");
    assert.equal(restored.id, id);
    assert.deepEqual(restored.players, rolled.players);
    assert.deepEqual(restored.dice, rolled.dice);
    const outsider = await open({ type: "join", code, name: "Other" });
    assert.equal((await outsider.next("closed")).code, 4005);
  },
);
test(
  "Voice requires the current seat token. Expired seats are released.",
  { timeout: 4000 },
  async (t) => {
    const { open, host, guest, code, token } = await setup(t, { graceMs: 75 });
    const denied = await open({ game: code, token: "wrong" }, "/voice");
    assert.equal((await denied.next("closed")).code, 4004);
    const audio = await open({ game: code, token }, "/voice");
    assert.equal((await audio.next(undefined)).members[0].name, "An");
    host.ws.terminate();
    await audio.next("closed");
    await guest.next("room", (r) => r.host === 1 && !r.seats[0]);
    const expired = await open({ type: "resume", code, token });
    assert.equal((await expired.next("closed")).code, 4004);
  },
);

test(
  "A bot replaces a timed-out player and the other player can keep playing",
  { timeout: 4000 },
  async (t) => {
    const { host, guest } = await setup(t, { graceMs: 65 });
    guest.send({ type: "ready" });
    await host.next("room", (r) => r.seats[1]?.ready);
    host.send({ type: "start" });
    const { question } = await host.next("state");
    const [active, waiting] =
      question.player === 0 ? [host, guest] : [guest, host];
    active.ws.terminate();
    const lobby = await waiting.next(
      "room",
      (r) => r.seats[question.player].bot,
    );
    assert.equal(lobby.self, lobby.host);
    const next = await waiting.next("state", (s) => s.rolling);
    assert.equal(next.players[next.turn].bot, true);
  },
);

test(
  "Sâm lobby toggles bots, validates stakes and restores only the player's own hand",
  { timeout: 4000 },
  async (t) => {
    const config = { game: "sam", count: 5, stake: 50000, practice: true };
    const { host, guest, open, code, token } = await setup(t, {}, config);
    for (const change of [
      { stake: 9 },
      { stake: 50001 },
      { stake: 10.5 },
      { count: 6 },
      { practice: false },
    ]) {
      const invalid = await open({
        type: "create",
        name: "Player",
        settings: { ...config, ...change },
      });
      assert.equal(
        (await invalid.next("closed")).code,
        change.practice === false ? 4010 : 4000,
      );
    }
    guest.send({ type: "bot", slot: 2 });
    assert.equal((await guest.next("error")).reason, "invalid");
    host.send({ type: "bot", slot: 2 });
    await host.next("room", (r) => r.seats[2]?.bot);
    host.send({ type: "bot", slot: 2 });
    await host.next("room", (r) => !r.seats[2]);
    for (let slot = 2; slot < 5; slot++) host.send({ type: "bot", slot });
    guest.send({ type: "ready" });
    await host.next("room", (r) => r.seats.every((p) => p) && r.seats[1].ready);
    host.send({ type: "start" });
    const data = await host.next("sam");
    assert.equal(data.players.length, 5);
    assert.equal(data.players[0].hand.length, 10);
    assert.equal(data.players[1].hand, undefined);
    const other = await guest.next("sam");
    assert.equal(other.players[0].hand, undefined);
    assert.equal(
      new Set([...other.players[1].hand, ...data.players[0].hand]).size,
      20,
    );
    const resumed = await open({ type: "resume", code, token });
    const restored = await resumed.next("sam");
    assert.deepEqual(restored.players[0].hand, data.players[0].hand);
    if (!data.result) {
      assert.equal(restored.players[1].hand, undefined);
      resumed.send({ type: "answer", id: data.id, action: "declare" });
      const next = await resumed.next("sam", (d) => d.phase === "play");
      resumed.send({
        type: "answer",
        id: data.id,
        serial: next.serial,
        action: "play",
        cards: [other.players[1].hand[0]],
      });
      assert.equal((await resumed.next("error")).reason, "invalid");
    }
  },
);

test(
  "Sâm directory excludes unlisted and City rooms, reports bot counts, supports code and atomic quick joins",
  { timeout: 6000 },
  async (t) => {
    const { open, origin } = await setup(t);
    const list = async () => {
      const res = await fetch(origin + "/api/sam/tables");
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "no-store");
      return res.json();
    };
    const create = async (stake, count, listed = true) => {
      const client = await open({
        type: "create",
        name: "Test",
        settings: { game: "sam", practice: true, count, stake, listed },
      });
      const { code, token } = await client.next("welcome");
      await client.next("room");
      return { ...client, code, token };
    };
    const quick = async (count = 0, practice = true) =>
      open({ type: "quick", name: "Quick", count, practice });
    const privateRoom = await create(10, 4, false);
    assert.deepEqual(await list(), []);
    assert.equal((await (await quick()).next("closed")).code, 4013);
    const direct = await open({
      type: "join",
      code: privateRoom.code,
      name: "Invited",
    });
    assert.equal((await direct.next("welcome")).code, privateRoom.code);
    const first = await create(500, 5);
    const second = await create(50, 4);
    second.send({ type: "bot", slot: 1 });
    second.send({ type: "bot", slot: 2 });
    await second.next("room", (r) => r.seats[2]?.bot);
    assert.deepEqual((await list())[0], {
      code: second.code,
      count: 4,
      stake: 50,
      occupied: 3,
      bots: 2,
      playing: false,
      practice: true,
    });
    assert.equal((await (await quick(0, false)).next("closed")).code, 4010);
    const joins = await Promise.all([quick(), quick()]);
    const results = await Promise.all(joins.map((c) => c.next("welcome")));
    assert.deepEqual(
      results.map((r) => r.code).sort(),
      [first.code, second.code].sort(),
    );
    assert.equal((await (await quick(4)).next("closed")).code, 4013);
    const joining = joins[results.findIndex((r) => r.code === second.code)];
    joining.send({ type: "ready" });
    await second.next("room", (r) => r.seats[3]?.ready);
    const voice = await open(
      { game: second.code, token: second.token },
      "/voice",
    );
    assert.equal((await voice.next(undefined)).members.length, 1);
    const rejected = await open(
      { game: first.code, token: second.token },
      "/voice",
    );
    assert.equal((await rejected.next("closed")).code, 4004);
    second.send({ type: "start" });
    await second.next("sam");
    assert.equal(
      (await list()).find((r) => r.code === second.code).playing,
      true,
    );
  },
);
