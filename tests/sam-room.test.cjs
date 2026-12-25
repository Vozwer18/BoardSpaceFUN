const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { createRooms } = require("../rooms.cjs");
const { rank } = require("../sam-rules.js");

function fixture(t) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });

  const rooms = createRooms();
  t.after(() => rooms.close());
  const clients = [];
  function join() {
    const i = clients.length;
    const ws = new EventEmitter();
    const c = { send: (msg) => ws.emit("message", JSON.stringify(msg)) };
    ws.readyState = 1;
    ws.send = (msg) => {
      const data = JSON.parse(msg);
      c[data.type] = data;
    };
    ws.close = (code) => {
      ws.readyState = 3;
      c.closed = code;
      ws.emit("close");
    };
    rooms.connect(ws);
    c.send({
      name: "P" + i,
      ...(i === 0
        ? {
            type: "create",
            settings: { game: "sam", count: 5, stake: 10, practice: true },
          }
        : { type: "join", code: clients[0].welcome.code }),
    });
    clients.push(c);
    return c;
  }
  function start() {
    for (const c of clients.slice(1)) c.send({ type: "ready" });
    clients[0].send({ type: "start" });
  }
  function answer(c, action, cards) {
    const { id, serial } = c.sam;
    c.send({ type: "answer", id, serial, action, cards });
  }
  // A random hand can end immediately. Advance through any instant wins.
  function regular() {
    while (clients[0].sam.phase === "done") t.mock.timers.tick(7000);
    assert.equal(clients[0].sam.phase, "declare");
  }
  function catchSam() {
    const hands = clients
      .filter((c) => !c.room.seats[c.room.self].watching)
      .map((c) => c.sam.players.find((p) => p.i === c.room.self).hand);
    // At least one adjacent pair allows the second seat to beat the first.
    const caller = hands.findIndex(
      (h, i) => rank(h[0]) < rank(hands[(i + 1) % hands.length].at(-1)),
    );
    const blocker = (caller + 1) % hands.length;
    const high = hands[blocker].at(-1);
    const low = hands[caller][0];
    answer(clients[caller], "declare");
    answer(clients[caller], "play", [low]);
    answer(clients[blocker], "play", [high]);
    return blocker;
  }
  return { clients, join, start, regular, answer, catchSam };
}

test("Watchers have no hand or actions, kicks wait for settlement, all ready starts immediately", (t) => {
  const f = fixture(t),
    host = f.join(),
    guest = f.join();
  f.start();
  f.regular();
  const viewer = f.join();
  assert.equal(viewer.room.seats[2].watching, true);
  assert.equal(viewer.sam.players.length, 2);
  assert(viewer.sam.players.every((p) => p.hand === undefined));
  f.answer(viewer, "declare");
  assert.equal(viewer.error.reason, "invalid");
  guest.send({ type: "kick", slot: 0 });
  assert.equal(guest.error.reason, "invalid");
  host.send({ type: "kick", slot: 1 });
  assert.equal(guest.closed, undefined);
  assert(guest.room.seats[1].kicked);
  const id = host.sam.id;
  const winner = f.catchSam();
  assert.equal(guest.closed, 4014);
  assert.equal(viewer.sam.phase, "done");
  assert.equal(host.room.nextIn, 7000);
  host.send({ type: "ready", id });
  assert.equal(host.sam.id, id);
  viewer.send({ type: "ready", id });
  assert.notEqual(host.sam.id, id);
  assert.equal(host.sam.turn, winner === 1 ? 2 : 0);
  assert.equal(viewer.sam.players.find((p) => p.i === 2).count, 10);
});

test("Winner leads after 7 seconds and priority passes to the next seat if they leave", (t) => {
  const f = fixture(t),
    host = f.join();
  f.join();
  f.join();
  f.start();
  f.regular();
  const first = f.catchSam(),
    id = host.sam.id;
  t.mock.timers.tick(6999);
  assert.equal(host.sam.id, id);
  t.mock.timers.tick(1);
  assert.notEqual(host.sam.id, id);
  assert.equal(host.sam.turn, first);
  f.regular();
  const winner = f.catchSam();
  f.clients[winner].send({ type: "leave" });
  const next = f.clients[(winner + 1) % 3];
  t.mock.timers.tick(7000);
  assert.equal(next.sam.turn, (winner + 1) % 3);
});
