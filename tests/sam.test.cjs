const { test } = require("node:test");
const assert = require("node:assert/strict");
const { combo, beats, hint, minimum } = require("../sam-rules.js");
const { deal, white, penalty, createSam } = require("../sam-engine.cjs");

test("Low A and 2 runs and high A runs, no suit tiebreaks", () => {
  assert.ok(combo([44, 48, 0]));
  assert.ok(beats([0, 4, 8], [44, 48, 0]));
  assert.ok(combo([36, 40, 44]));
  for (const cards of [
    [0, 0],
    [52],
    [40, 44, 48],
    [48, 0, 0 + 1, 4],
    [48, 4, 8],
    [36, 40, 44, 48],
  ])
    assert.equal(combo(cards), null);
  assert.ok(beats([48, 0, 4], [44, 48, 0]));
  assert.ok(beats([48, 0, 4, 8], [44, 48, 0, 4]));
  assert.ok(beats([32, 36, 40, 44], [48, 0, 4, 8]));
  assert.ok(!beats([51], [48]));
  assert.ok(beats([48, 49], [44, 45]));
  assert.ok(beats([4, 5, 6, 7], [51]));
  assert.ok(!beats([4, 5, 6, 7], [44]));
  assert.equal(minimum(4, 10), 200);
  assert.equal(minimum(5, 50000), 1000000);
  assert.equal(penalty([0, 1, 48, 49, 50, 51]), 22);
  assert.equal(penalty([0, 1, 2, 3, 4, 5, 6, 7, 48, 49]), 15);
});
test("Every table uses one 1/200 gate and deals distinct cards with precisely the chosen number of instant wins", () => {
  for (const size of [4, 5]) {
    for (let gate = 0; gate < 200; gate++) {
      let calls = 0;
      const { hands, types } = deal(size, (n) => {
        if (n === 200) {
          calls++;
          return gate;
        }
        return Math.floor(Math.random() * n);
      });
      assert.equal(calls, 1);
      assert.equal(new Set(hands.flat()).size, size * 10);
      assert.equal(types.filter(Boolean).length, gate === 0 ? 1 : 0);
      assert.deepEqual(hands.map(white), types);
    }
  }
});
function table(t, hands, types = hands.map(() => null)) {
  const game = createSam(
    { stake: 10, practice: true },
    hands.map(() => ({})),
    () => {},
    null,
    () => ({ hands, types }),
  );
  game.start();
  t.after(() => game.stop());
  const view = (i = 0) => game.snapshot(i);
  const act = (action, i, cards) => {
    const { id, serial } = view();
    return game.answer(i, { id, serial, action, cards });
  };
  return { game, view, act };
}
test("First blocker alone receives 20 times the number of opponents even on the caller's final play", (t) => {
  for (let n = 2; n <= 5; n++) {
    const { act, view } = table(
      t,
      Array.from({ length: n }, (_, i) => [4 * i]),
    );
    assert.ok(act("declare", 0));
    assert.ok(act("play", 0, [0]));
    for (let i = 1; i < n - 1; i++) assert.ok(act("pass", i));
    assert.ok(act("play", n - 1, [(n - 1) * 4]));
    assert.equal(view().result.reason, "caught");
    assert.deepEqual(view().transfers, [
      {
        from: 0,
        to: n - 1,
        multiple: (n - 1) * 20,
        why: "caught",
        amount: (n - 1) * 200,
      },
    ]);
    assert.ok(!act("play", 0, [0]));
  }
});
test("Successful Sâm and instant wins pay from each other player", (t) => {
  const { act, view } = table(t, [[48], [12], [13]]);
  act("declare", 0);
  act("play", 0, [48]);
  act("pass", 1);
  act("pass", 2);
  assert.equal(view().result.reason, "sam");
  assert.deepEqual(
    view().players.map((p) => p.delta),
    [400, -200, -200],
  );
  const win = table(t, [[12], [48], [13]], [null, "twos", null]);
  assert.deepEqual(
    win.view().players.map((p) => p.delta),
    [-200, 400, -200],
  );
});
test("Chained cuts charge the previous player 8, 10, 15, 20, 25 and reset after passes", (t) => {
  const hands = Array.from({ length: 5 }, () => []);
  const { view, act, game } = table(t, hands);
  const first = view().turn;
  const seq = [[48], ...[0, 4, 8, 12, 16].map((n) => [n, n + 1, n + 2, n + 3])];
  seq.forEach((cards, i) => hands[(first + i) % 5].push(...cards));
  hands.forEach((h, i) => {
    h.push(30 + i);
    act("skip", i);
  });
  const before = view();
  seq.forEach((cards, i) => assert.ok(act("play", (first + i) % 5, cards)));
  assert.ok(
    !game.answer(first, { ...before, action: "play", cards: [30 + first] }),
  );
  assert.deepEqual(
    view().transfers.map((v) => v.multiple),
    [8, 10, 15, 20, 25],
  );
  assert.equal(
    view().players.reduce((s, p) => s + p.delta, 0),
    0,
  );
  assert.deepEqual(view().history, [seq[4], seq[3]]);
  for (let j = 1; j < 5; j++) act("pass", (first + j) % 5);
  assert.equal(view().chain, 0);
  assert.deepEqual(view().history, []);
  assert.equal(view().turn, first);
  assert.ok(act("play", first, [30 + first]));
  assert.equal(view().result.reason, "out");
});
test("Private hands and complete games with valid automatic moves", (t) => {
  for (let n = 2; n <= 5; n++) {
    const hands = deal(n).hands;
    const { act, view } = table(t, hands);
    assert.equal(view().players[1].hand, undefined);
    hands.forEach((_, i) => act("skip", i));
    assert.ok(!act("play", view().turn, [99]));
    assert.ok(!act("pass", view().turn));
    for (let k = 0; k < 210 && !view().result; k++) {
      const { turn, pile } = view();
      const cards = hint(view(turn).players[turn].hand, pile);
      assert.ok(act(cards ? "play" : "pass", turn, cards));
    }
    assert.equal(view().phase, "done");
    assert.equal(
      view().players.reduce((s, p) => s + p.delta, 0),
      0,
    );
  }
});

test("Short wallet is split proportionally without creating coins", () => {
  const players = [0, 1, 2].map((i) => ({ i })),
    transfers = [
      { from: 0, to: 1, multiple: 8 },
      { from: 0, to: 2, multiple: 15 },
    ];
  require("../sam-engine.cjs").distribute(
    transfers,
    players,
    new Map([[0, 201]]),
    10,
  );
  assert.deepEqual(
    players.map((p) => p.delta),
    [-201, 70, 131],
  );
  assert.deepEqual(
    transfers.map((t) => t.amount),
    [70, 131],
  );
});
test("A caller with 20× cannot be charged the full 80× when blocked", async (t) => {
  let receipt;
  const game = createSam(
    { stake: 10, practice: false },
    Array.from({ length: 5 }, (_, i) => ({ playerId: i + 1, balance: 200 })),
    () => {},
    async (summary) => {
      receipt = summary;
    },
    () => ({ hands: [[0], [4], [8], [12], [16]], types: Array(5).fill(null) }),
  );
  t.after(() => game.stop());
  game.start();
  for (const [i, action, cards] of [
    [0, "declare"],
    [0, "play", [0]],
    [1, "play", [4]],
  ]) {
    const { id, serial } = game.snapshot(i);
    assert(game.answer(i, { id, serial, action, cards }));
  }
  assert.deepEqual(
    receipt.players.map((p) => p.delta),
    [-200, 200, 0, 0, 0],
  );
  assert.equal(receipt.transfers[0].amount, 200);
});
