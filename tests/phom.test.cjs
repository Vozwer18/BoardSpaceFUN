const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { EventEmitter } = require("node:events");
const { createPhom, payouts, deal } = require("../phom-engine.cjs");
const {
  card,
  points,
  isValidPhom,
  isUKhan,
  findBestPhoms,
  checkU,
  canEat,
  rankPlayers,
  sendCardsToPrevPhoms,
} = require("../phom-rules.cjs");
const { createRooms } = require("../rooms.cjs");
const cards = (...ids) => ids.map(card);
const seats = () =>
  Array.from({ length: 4 }, (_, i) => ({ name: "P" + i, pic: i, bot: false }));
const settings = {
  game: "phom",
  count: 4,
  stake: 10,
  practice: true,
  listed: true,
  enableDenChot: true,
  enableUKhan: true,
};
test("Phỏm rank, sets, suited low/high ace, no wrap and Ù khan gaps", () => {
  assert.deepEqual(card(51), { rank: 13, suit: 3, id: 51 });
  assert.equal(points(cards(0, 40, 44, 48)), 37);
  for (const input of [
    [0, 4, 8],
    [40, 44, 48, 0],
    [19, 17, 16, 18],
    [48, 50, 49],
  ])
    assert(isValidPhom(cards(...input)));
  for (const input of [
    [0, 48, 4],
    [0, 5, 8],
    [1, 2, 2],
    [40, 48],
    [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48],
  ])
    assert(!isValidPhom(cards(...input)));
  const loose = cards(0, 5, 10, 15, 20, 25, 30, 35, 39);
  assert(isUKhan(loose.slice(0, 8)));
  for (const id of [3, 4, 8, 44, 48]) assert(!isUKhan([...loose, card(id)]));
  assert(isUKhan(cards(0, 5, 10, 15, 20, 25, 30, 35, 36)));
});
test("DFS resolves crossing melds and must cover all taken cards", () => {
  const hand = cards(0, 4, 8, 9, 10, 12, 16, 20, 49);
  const best = findBestPhoms(hand);
  assert.equal(best.points, 16);
  assert.equal(findBestPhoms(hand, [card(49)]), null);
  const constrained = findBestPhoms(hand, [card(9)]);
  assert.equal(constrained.points, 16);
  assert.equal(new Set(constrained.phoms.flat().map((c) => c.id)).size, 6);
  assert(
    !canEat(
      { hand: cards(0, 4, 9), eatenCards: [card(9)], i: 1 },
      { ...card(8), sourcePlayerId: 0 },
    ),
  );
  assert.equal(checkU(cards(0, 4, 8, 12, 13, 14, 24, 28, 32)).reason, "u");
  assert.equal(checkU(cards(0, 4, 8, 12, 13, 14, 24, 28, 32, 50)).reason, "u");
  assert.equal(
    checkU(cards(0, 4, 8, 12, 13, 14, 24, 28, 32, 36)).reason,
    "tron",
  );
  assert.equal(
    checkU(cards(0, 4, 8, 12, 13, 14, 24, 28, 32, 50), [card(50)]),
    null,
  );
});
test("Sending explores chains without changing the previous player's cards", () => {
  const previous = [{ i: 2, phoms: [cards(12, 16, 20)] }];
  const s = sendCardsToPrevPhoms(cards(28, 24, 48), previous);
  assert.deepEqual(
    s.moves.map((m) => m.card.id),
    [24, 28],
  );
  assert.equal(s.discard.id, 48);
  assert.equal(s.score, 0);
  assert.equal(previous[0].phoms[0].length, 3);
});
test("Ties, móm, three-card and optional chốt liability", () => {
  const players = seats().map((p, i) => ({
    ...p,
    i,
    hand: cards(i),
    turnOrder: (i + 3) % 4,
    isMom: i > 1,
    eatenCards: [],
  }));
  players[2].hand = cards(51);
  assert.deepEqual(
    rankPlayers(players).map((p) => p.i),
    [1, 0, 2, 3],
  );
  const winner = players[1];
  assert.deepEqual(
    payouts(players, winner, "points", null, true).transfers.map(
      (t) => t.multiple,
    ),
    [1, 5, 5],
  );
  assert.deepEqual(payouts(players, winner, "gui", 0, true).transfers, [
    { from: 0, to: 1, multiple: 15, why: "den" },
  ]);
  assert.deepEqual(
    payouts(players, winner, "tron", 0, false).transfers.map((t) => t.multiple),
    [10, 10, 10],
  );
  winner.eatenCards = cards(0, 4, 8).map((c) => ({ ...c, sourcePlayerId: 2 }));
  assert.deepEqual(payouts(players, winner, "tron", 0, true).transfers, [
    { from: 2, to: 1, multiple: 30, why: "den" },
  ]);
});
function submit(g, action, card) {
  const s = g.snapshot(0);
  return g.answer(s.turn, { id: s.id, serial: s.serial, action, card });
}
test("Cannot discard a taken card or its support, act out of turn or reuse a serial", (t) => {
  const custom = () => ({
    hands: [
      cards(8, 13, 18, 23, 24, 29, 34, 39, 40, 45),
      cards(0, 4, 14, 19, 25, 30, 35, 41, 46),
      [],
      [],
    ],
    noc: [],
  });
  const g = createPhom(
    { ...settings, enableUKhan: false },
    seats(),
    () => {},
    null,
    custom,
    { first: 0 },
  );
  t.after(() => g.stop());
  g.start();
  const s = g.snapshot(0),
    msg = { id: s.id, serial: s.serial, action: "DISCARD", card: 8 };
  assert(!g.answer(1, msg));
  assert(g.answer(0, msg));
  assert(!g.answer(0, msg));
  assert(submit(g, "EAT"));
  assert.equal(g.snapshot(1).transfers[0].multiple, 1);
  for (const c of [8, 0, 4, "14", 50]) assert(!submit(g, "DISCARD", c));
  assert(submit(g, "DISCARD", 14));
});
test("100 deals keep private hands, terminate and balance", () => {
  for (let n = 0; n < 100; n++) {
    const { hands, noc } = deal(n % 4);
    assert.equal(noc.length, 15);
    assert.equal(hands[n % 4].length, 10);
    assert.equal(new Set([...hands.flat(), ...noc].map((c) => c.id)).size, 52);
    const g = createPhom(settings, seats(), () => {});
    try {
      g.start();
      for (let i = 0; !g.done; i++) {
        assert(i < 55);
        const s = g.snapshot(g.snapshot(0).turn);
        const other = g.snapshot((s.turn + 1) % 4);
        assert.equal(other.players[s.turn].hand, undefined);
        assert.equal(other.hint, undefined);
        assert.equal(other.preview, undefined);
        assert(s.players.every((p) => p.discardedCards.length <= 4));
        assert(g.answer(s.turn, { id: s.id, serial: s.serial, ...s.hint }));
      }
      const end = g.snapshot(0);
      assert.equal(
        end.players.reduce((sum, p) => sum + p.delta, 0),
        0,
      );
      if (end.result.reason === "points") {
        assert(end.players.every((p) => p.discardedCards.length === 4));
        assert.equal(
          end.noc,
          end.transfers.filter((v) => ["eat", "chot"].includes(v.why)).length,
        );
      }
    } finally {
      g.stop();
    }
  }
});
test("Independent Phỏm and Sâm directories, private rooms, four seats, quick join and rematch", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const rooms = createRooms();
  t.after(() => rooms.close());
  function open(msg) {
    const ws = new EventEmitter(),
      c = { send: (m) => ws.emit("message", JSON.stringify(m)) };
    ws.readyState = 1;
    ws.send = (raw) => {
      const data = JSON.parse(raw);
      c[data.type] = data;
    };
    ws.close = (code) => {
      c.closed = code;
      ws.readyState = 3;
      ws.emit("close");
    };
    rooms.connect(ws);
    c.send({ name: "P", ...msg });
    return c;
  }
  assert.equal(
    open({ type: "create", settings: { ...settings, count: 5 } }).closed,
    4000,
  );
  const host = open({ type: "create", settings });
  open({ type: "create", settings: { ...settings, listed: false } });
  assert.equal(rooms.tables().length, 0);
  assert.equal(rooms.tables("phom").length, 1);
  assert.equal(open({ type: "quick", practice: true, count: 4 }).closed, 4013);
  const peer = open({ type: "quick", game: "phom", practice: true, count: 4 });
  assert.equal(peer.welcome.code, host.welcome.code);
  for (const slot of [2, 3]) {
    host.send({ type: "bot", slot });
    if (slot === 2) peer.send({ type: "ready" });
    host.send({ type: "start" });
    if (slot === 2) assert.equal(host.error.reason, "teams");
  }
  const initial = host.phom.id;
  for (let i = 0; host.phom.phase !== "done"; i++) {
    assert(i < 55);
    t.mock.timers.tick(host.phom.remaining);
  }
  const winner = host.phom.result.winner;
  t.mock.timers.tick(7000);
  assert.notEqual(host.phom.id, initial);
  assert.equal(host.phom.dealer, winner);
});

test(
  "Phỏm receipt retries credit the shared wallet once and leave Sâm history untouched",
  { skip: !process.env.TEST_MYSQL_URL },
  async (t) => {
    const url = process.env.TEST_MYSQL_URL;
    const db = await require("mysql2/promise").createConnection(url);
    const accounts = require("../accounts.cjs").createAccounts(url);
    t.after(async () => {
      await accounts.close();
      await db.end();
    });
    const [player] = await db.execute(
      "INSERT INTO players(display_name) VALUES ('Tester')",
    );
    const id = player.insertId;
    await db.execute(
      "INSERT INTO accounts(player_id,username,password_salt,password_hash) VALUES (?,?,RANDOM_BYTES(16),RANDOM_BYTES(64))",
      [id, randomUUID().slice(0, 14).replaceAll("-", "")],
    );
    await db.execute("INSERT INTO wallets(player_id) VALUES (?)", [id]);
    const table = seats();
    table.forEach((p, i) => (p.bot = i !== 0));
    Object.assign(table[0], { playerId: id, balance: 5000 });
    const room = {
      id: randomUUID(),
      code: "TESTABCD",
      listed: false,
      enableDenChot: true,
      enableUKhan: true,
    };
    const fixed = () => {
      const winner = cards(0, 5, 10, 15, 20, 25, 30, 35, 36, 41);
      const rest = Array.from({ length: 52 }, (_, i) => card(i)).filter(
        (c) => !winner.some((w) => w.id === c.id),
      );
      return {
        hands: [
          winner,
          rest.splice(0, 9),
          rest.splice(0, 9),
          rest.splice(0, 9),
        ],
        noc: rest,
      };
    };
    let summary;
    const g = createPhom(
      { ...settings, practice: false },
      table,
      () => {},
      async (data) => {
        summary = data;
      },
      fixed,
      { first: 0, room },
    );
    t.after(() => g.stop());
    g.start();
    assert.equal(summary.result.reason, "khan");
    await Promise.all([accounts.settle(summary), accounts.settle(summary)]);
    const [[row]] = await db.execute(
      "SELECT balance, (SELECT COUNT(*) FROM phom.hand_players WHERE hand_id=?) n, (SELECT COUNT(*) FROM phom.transfers WHERE hand_id=?) t, (SELECT COUNT(*) FROM sam_loc.settlements WHERE hand_id=?) s FROM boardspace.wallets WHERE player_id=?",
      [g.id, g.id, g.id, id],
    );
    assert.deepEqual([row.balance, row.n, row.t, row.s], [5150, 4, 3, 0]);
    const bad = {
      ...summary,
      id: randomUUID(),
      players: summary.players.map((p) => ({
        ...p,
        delta: p.id ? -9999 : p.delta,
      })),
    };
    await assert.rejects(accounts.settle(bad), /Wallet unavailable/);
    const [[rolledBack]] = await db.execute(
      "SELECT COUNT(*) n FROM phom.settlements WHERE hand_id=?",
      [bad.id],
    );
    assert.equal(rolledBack.n, 0);
  },
);

test("Seeded full hands cover sending out, round-four liability and its opt-out", (t) => {
  function replay(seed, enableDenChot) {
    const fixed = (dealer) =>
      deal(dealer, (m) => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed % m;
      });
    const g = createPhom(
      { ...settings, enableDenChot },
      seats(),
      () => {},
      null,
      fixed,
      { first: 0 },
    );
    t.after(() => g.stop());
    g.start();
    for (let n = 0; !g.done; n++) {
      assert(n < 55);
      const s = g.snapshot(g.snapshot(0).turn);
      assert(submit(g, s.hint.action, s.hint.card));
    }
    return g.snapshot(0);
  }
  const liability = replay(85, true);
  assert.deepEqual(liability.result, {
    winner: 3,
    reason: "gui",
    denReason: "chot",
    denSeat: 2,
  });
  assert.equal(liability.players[3].hand.length, 0);
  assert(liability.players[3].sent.length > 0);
  assert.equal(liability.transfers.find((v) => v.why === "chot").multiple, 4);
  assert.equal(liability.transfers.at(-1).multiple, 15);
  const normal = replay(85, false);
  assert.equal(normal.result.denSeat, null);
  assert.deepEqual(
    normal.transfers.slice(-3).map((v) => v.multiple),
    [5, 5, 5],
  );
  assert.equal(replay(287, true).result.denReason, "three");
  assert.equal(replay(279, true).result.reason, "tron");
});
