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
test("A fourth J may be taken only when no taken J is trapped in the same set", () => {
  const player = { i: 1, hand: cards(40, 41, 42), eatenCards: [] };
  const last = { ...card(43), sourcePlayerId: 0 };
  assert(canEat(player, last));
  player.eatenCards = cards(41);
  assert(!canEat(player, last));
  // J♦ can instead form 9♦-10♦-J♦ while the other three J's form a set.
  player.hand.push(...cards(33, 37));
  assert(canEat(player, last));
  assert(!canEat({ ...player, hand: cards(40, 41, 33, 37) }, last));
});

test("Each run needs separate support for every taken card, including high aces and Ù", () => {
  const run = [0, 4, 8, 12, 16, 20];
  for (let n = 3; n <= 6; n++) {
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++) {
        const hand = run.slice(0, n);
        const taken = cards(hand[a], hand[b]);
        const split = n === 6 && a < 3 && b >= 3;
        assert.equal(
          canEat(
            {
              i: 1,
              hand: cards(...hand.filter((id) => id !== hand[b])),
              eatenCards: [taken[0]],
            },
            { ...taken[1], sourcePlayerId: 0 },
          ),
          split,
        );
        const plan = findBestPhoms(cards(...hand), taken);
        if (split)
          assert.deepEqual(
            plan.phoms.map((group) => group.length),
            [3, 3],
          );
        else assert.equal(plan, null);
      }
  }
  const nine = cards(28, 32, 36, 40, 44, 48, 0, 9, 10);
  assert.equal(checkU(nine, cards(32, 44)), null);
  const win = checkU(cards(32, 36, 40, 44, 48, 0, 9, 10, 11), cards(40, 0));
  assert.equal(win.reason, "u");
  assert.deepEqual(
    win.phoms.map((g) => g.length),
    [3, 3, 3],
  );
  assert.equal(
    checkU(cards(32, 36, 40, 44, 48, 0, 9, 10, 11), cards(44, 0)),
    null,
  );
});

test("After two legal takes, sorting, discarding, manual lay and Auto respect the split", (t) => {
  const init = [
    [8, 20, 1, 6, 11, 18, 23, 26, 33, 45],
    [0, 4, 12, 16, 25, 30, 39, 46, 51],
  ];
  const g = createPhom(
    { ...settings, count: 2 },
    seats().slice(0, 2),
    () => {},
    null,
    () => ({
      hands: init.map((hand) => cards(...hand)),
      noc: Array.from({ length: 52 }, (_, i) => card(i)).filter(
        (c) => !init.flat().includes(c.id),
      ),
    }),
    { first: 0 },
  );
  t.after(() => g.stop());
  g.start();
  assert(submit(g, "DISCARD", 8));
  assert(submit(g, "EAT"));
  assert(submit(g, "DISCARD", 51));
  assert(submit(g, "DRAW"));
  assert(submit(g, "DISCARD", 20));
  assert(submit(g, "EAT"));
  const groups = [
    [0, 4, 8],
    [12, 16, 20],
  ];
  assert.deepEqual(g.snapshot(1).sortMelds, groups);
  for (const id of groups.flat()) assert(!submit(g, "DISCARD", id));
  for (let i = 0; i < 30; i++) {
    const s = g.snapshot(1);
    if (s.turn === 1 && s.phase === "SHOWDOWN_MELD") break;
    const { action, card } = g.snapshot(s.turn).hint;
    assert(submit(g, action, card));
  }
  const s = g.snapshot(1);
  assert.equal(s.phase, "SHOWDOWN_MELD");
  assert.deepEqual(s.preview, groups);
  const lay = (cards) =>
    g.answer(1, { id: s.id, serial: s.serial, action: "MELD", cards });
  assert(!lay([8, 12, 16, 20]));
  assert(lay(groups.flat()));
  assert.deepEqual(g.snapshot(1).players[1].phoms, groups);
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
    noc: cards(1, 2, 3, 5, 6),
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
        assert(i < 100);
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
        assert.equal(end.noc, 0);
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
  }
  peer.send({ type: "ready" });
  host.send({ type: "start" });
  const initial = host.phom.id;
  peer.send({ type: "chat", text: "a".repeat(101) });
  peer.send({ type: "chat", emoji: 9 });
  peer.send({ type: "chat", text: "   " });
  assert.equal(host.chat, undefined);
  peer.send({ type: "chat", seat: 0, text: "😀".repeat(100) });
  assert.deepEqual(host.chat, {
    type: "chat",
    seat: 1,
    text: "😀".repeat(100),
  });
  host.send({ type: "chat", emoji: 0 });
  assert.deepEqual(peer.chat, { type: "chat", seat: 0, emoji: 0 });
  assert.equal(host.phom.id, initial);
  for (let i = 0; host.phom.phase !== "done"; i++) {
    assert(i < 100);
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
      assert(n < 100);
      const s = g.snapshot(g.snapshot(0).turn);
      assert(submit(g, s.hint.action, s.hint.card));
    }
    return g.snapshot(0);
  }
  const liability = replay(98, true);
  assert.deepEqual(liability.result, {
    winner: 0,
    reason: "gui",
    denReason: "chot",
    denSeat: 3,
  });
  assert.equal(liability.players[0].hand.length, 0);
  assert(liability.players[0].sent.length > 0);
  assert.equal(liability.transfers.find((v) => v.why === "chot").multiple, 4);
  assert.equal(liability.transfers.at(-1).multiple, 15);
  const normal = replay(98, false);
  assert.equal(normal.result.denSeat, null);
  assert.deepEqual(
    normal.transfers.slice(-3).map((v) => v.multiple),
    [5, 5, 5],
  );
  // These old hands used to win by taking a second card into the same meld.
  const jacks = replay(139, true);
  assert.equal(jacks.result.denReason, null);
  assert.deepEqual(
    jacks.players[2].eatenCards.map((c) => c.id),
    [41, 24],
  );
  assert.equal(replay(10, true).result.reason, "gui");
  const three = replay(135, true);
  assert.equal(three.result.denReason, "three");
  const winner = three.players[three.result.winner];
  assert.equal(winner.phoms.length, 3);
  for (const group of winner.phoms)
    assert.equal(
      winner.eatenCards.filter((c) => group.includes(c.id)).length,
      1,
    );
  assert.equal(replay(59, true).result.reason, "tron");
});

test("After rotations each seat has four discards at scoring, even at sparse tables", () => {
  for (const occupied of [
    [1, 3],
    [0, 1, 3],
    [0, 1, 2, 3],
  ]) {
    const count = occupied.length;
    let rotated = 0,
      scored = 0,
      extra = 0,
      replayed = 0;
    for (let seed = 1; seed <= 180; seed++) {
      let x = seed;
      const seeded = (dealer, _, size) =>
        deal(
          dealer,
          (m) => {
            x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
            return x % m;
          },
          size,
        );
      const game = createPhom(
        settings,
        seats().map((p, i) => (occupied.includes(i) ? p : null)),
        () => {},
        null,
        seeded,
        { first: 3 },
      );
      try {
        game.start();
        const victims = new Set();
        const initial = game.snapshot(3);
        assert.equal(game.snapshot(-1).sortMelds, undefined);
        assert.equal(initial.dealer, 3);
        assert.equal(initial.noc, 51 - 9 * count);
        for (let i = 0; !game.done; i++) {
          assert(i < 150);
          const s = game.snapshot(game.snapshot(3).turn);
          const who = s.players.find((p) => p.i === s.turn);
          assert(who);
          assert(s.players.filter((p) => p.hand).length === 1);
          assert(s.sortMelds.flat().every((c) => who.hand.includes(c)));
          const takenIds = new Set(who.eatenCards.map((c) => c.id));
          for (const group of [
            ...s.sortMelds,
            ...who.phoms,
            ...(s.meldChoices || []).flat(),
          ]) {
            assert(group.filter((id) => takenIds.has(id)).length <= 1);
          }
          if (s.phase === "SHOWDOWN_MELD")
            assert.equal(who.discardedCards.length, 3);
          if (s.hint.action === "EAT" && s.last.chot)
            victims.add(s.last.sourcePlayerId);
          if (s.hint.action === "DISCARD" && victims.delete(s.turn)) {
            assert.notEqual(who.isMom, null);
            assert.equal(who.discardedCards.length, 3);
            replayed++;
          }
          if (who.isMom !== null && s.phase === "TURN_ACTION") extra++;
          const before = s.players.map((p) =>
            p.discardedCards.map((c) => c.id),
          );
          const taken = s.hint.action === "EAT";
          assert(submit(game, s.hint.action, s.hint.card));
          const after = game.snapshot(3);
          assert.equal(after.noc, s.noc - Number(s.hint.action === "DRAW"));
          if (taken && !game.done) {
            rotated++;
            assert.equal(
              before[
                s.players.findIndex((p) => p.i === s.last.sourcePlayerId)
              ].pop(),
              s.last.id,
            );
            before.unshift(before.pop());
            assert.deepEqual(
              after.players.map((p) => p.discardedCards.map((c) => c.id)),
              before,
            );
          }
        }
        const result = game.snapshot(0);
        if (result.result.reason === "points") {
          scored++;
          assert.equal(result.noc, 52 - count * 13);
          assert(
            result.players.every(
              (p) => p.discardedCards.length === 4 && p.discardedCards[3].chot,
            ),
          );
          assert(result.players.every((p) => p.isMom !== null));
          const cards = result.players.flatMap((p) => [
            ...p.hand,
            ...p.phoms.flat(),
            ...p.discardedCards.map((c) => c.id),
          ]);
          assert.equal(cards.length + result.noc, 52);
          assert.equal(new Set(cards).size, cards.length);
        }
        assert.equal(
          result.players.reduce((n, p) => n + p.delta, 0),
          0,
        );
      } finally {
        game.stop();
      }
    }
    assert(rotated && scored && extra && replayed);
    const group = occupied.map((i) => ({ i, eatenCards: [] }));
    assert.equal(
      payouts(group, group[0], "tron", group[1].i, true).transfers[0].multiple,
      (count - 1) * 10,
    );
  }
});

// Play the first twelve discards so the manual meld fixtures have real piles.
function reachFourthDiscard(t, dealer, next = []) {
  const deck = Array.from({ length: 52 }, (_, i) => card(i)).filter(
    (c) => ![...dealer, ...next].some((x) => x.id === c.id),
  );
  const draws = deck.splice(0, 12);
  const rest = next.length ? [next, [], []] : [[], [], []];
  while (deck.length > 3)
    for (const hand of rest) if (hand.length < 9) hand.push(deck.shift());
  const lastDraw = dealer.pop();
  const g = createPhom(
    { ...settings, enableUKhan: false },
    seats(),
    () => {},
    null,
    () => ({
      hands: [[...dealer, draws[0]], ...rest],
      noc: [...deck.slice(0, 3), lastDraw, ...draws.slice(1).reverse()],
    }),
    { first: 0 },
  );
  t.after(() => g.stop());
  g.start();
  for (const c of draws) {
    assert(submit(g, "DISCARD", c.id));
    assert(submit(g, "DRAW"));
  }
  assert(g.snapshot(0).players.every((p) => p.discardedCards.length === 3));
  return g;
}

test("Manual meld choices are private, preserve taken cards, and allow laying in stages", (t) => {
  const g = reachFourthDiscard(t, cards(0, 4, 8, 24, 25, 26, 35, 38, 42, 45));
  function lay(cards) {
    const s = g.snapshot(0);
    return g.answer(0, { id: s.id, serial: s.serial, action: "MELD", cards });
  }
  assert.equal(g.snapshot(0).phase, "SHOWDOWN_MELD");
  assert.equal(g.snapshot(1).meldChoices, undefined);
  assert(!lay([0, 0, 0]));
  assert(!lay([0, 4, 24]));
  assert(!lay([0, 4, 51]));
  assert(lay([4, 8, 0]));
  assert.equal(g.snapshot(0).phase, "SHOWDOWN_MELD");
  assert(!lay([0, 4, 8]));
  assert(lay([26, 24, 25]));
  const s = g.snapshot(0);
  assert.equal(s.phase, "TURN_DISCARD");
  assert.deepEqual(s.players[0].hand, [35, 38, 42, 45]);
  assert.equal(s.players[0].phoms.length, 2);
});

test("A manual lay may not strand a taken card in the final round", (t) => {
  const g = reachFourthDiscard(
    t,
    cards(8, 13, 18, 23, 24, 29, 34, 39, 40, 45),
    cards(0, 4, 5, 6, 19, 25, 30, 35, 41),
  );
  assert(submit(g, "MELD"));
  assert(submit(g, "DISCARD", 8));
  assert(submit(g, "EAT"));
  const s = g.snapshot(1);
  assert.equal(s.phase, "SHOWDOWN_MELD");
  assert(
    !g.answer(1, {
      id: s.id,
      serial: s.serial,
      action: "MELD",
      cards: [4, 5, 6],
    }),
  );
  assert(
    g.answer(1, {
      id: s.id,
      serial: s.serial,
      action: "MELD",
      cards: [0, 4, 8],
    }),
  );
});
