const { test } = require("node:test");
const assert = require("node:assert/strict");
const rules = require("../tienlen-rules.js");
const {
  createTienLen,
  deal,
  cutPrice,
  leftovers,
} = require("../tienlen-engine.cjs");
const { groups } = require("../hand-sort.js");
const pair = (r) => [4 * r, 4 * r + 1];
const pairs = (start, n) =>
  Array.from({ length: n }, (_, i) => pair(start + i)).flat();
const quad = (r) => [4 * r, 4 * r + 1, 4 * r + 2, 4 * r + 3];
const run = (start, n) =>
  Array.from({ length: n }, (_, i) => 4 * ((start + i) % 13));
test("Tiến lên compares the top card including suit, not the lower cards", () => {
  const { combo, beats, ordered, hint } = rules;
  assert.ok(beats([4, 7], [5, 6]));
  assert.ok(beats([51], [50]));
  assert.ok(beats([16, 20, 27], [19, 23, 26]));
  assert.ok(!beats([19, 23, 26], [16, 20, 27]));
  assert.ok(!beats([16, 20, 24, 28], [4, 8, 12]));
  assert.ok(!beats([4, 5, 6], [0, 4, 8]));
  assert.ok(combo([0, 1, 2]));
  for (const invalid of [
    [],
    [0, 0],
    [52],
    [-1],
    [40, 44, 48],
    [48, 49, 0, 1, 4, 5],
    [40, 41, 44, 45, 48, 49],
    [2, 4],
  ])
    assert.equal(combo(invalid), null);
  assert.deepEqual(ordered([4, 0, 48, 44]), [44, 48, 0, 4]);
  assert.deepEqual(ordered([4, 0, 48]), [48, 0, 4]);
  assert.ok(beats([48, 0, 4], [45, 49, 3]));
  assert.ok(beats([44, 48, 3], [47, 51, 2]));
  assert.ok(beats([36, 40, 44], [48, 0, 4]));
  assert.deepEqual(hint([47, 51, 3], [44, 48, 2]), [47, 51, 3]);
  assert.deepEqual(groups([0, 44, 48], null, rules), [[44, 48, 0]]);
  assert.ok(!rules.canPlay([1], [], true));
});
test("Hints can find a higher last suit for either low-start run", () => {
  assert.deepEqual(rules.hint([44, 48, 0, 3], [45, 49, 1]), [44, 48, 3]);
  assert.deepEqual(rules.hint([48, 0, 4, 7], [49, 1, 6]), [48, 0, 7]);
  assert.equal(rules.beats([48, 0, 4], [16, 20, 24]), false);
  assert.equal(rules.beats([44, 48, 0, 4], [16, 20, 24]), false);
});

test("Tiến lên cut matrix and non-overlapping leftovers", () => {
  const a = pairs(0, 3),
    b = quad(5),
    c = pairs(7, 4);
  for (const cards of [a, b, c]) assert.ok(rules.beats(cards, [51]));
  assert.ok(!rules.beats(a, [49, 51]));
  for (const cards of [b, c]) {
    assert.ok(rules.beats(cards, [48, 51]));
    assert.ok(rules.beats(cards, a));
    assert.ok(!rules.beats(cards, [48, 49, 51]));
  }
  assert.ok(rules.beats(c, b));
  assert.ok(!rules.beats(b, c));
  for (const [low, high] of [
    [a, pairs(3, 3)],
    [b, quad(6)],
    [c, pairs(8, 4)],
  ]) {
    assert.ok(rules.beats(high, low));
    assert.ok(!rules.beats(low, high));
  }
  assert.deepEqual(
    [cutPrice([48, 51]), cutPrice(a), cutPrice(b), cutPrice(c)],
    [6, 6, 8, 10],
  );
  assert.deepEqual(leftovers([...a, 48, 51]), ["black", "red", "threePairs"]);
  assert.deepEqual(leftovers(c), ["fourPairs"]);
  assert.deepEqual(leftovers([...quad(3), ...pairs(4, 3)]), [
    "quad",
    "threePairs",
  ]);
});
function fixture(t, hands, options = {}) {
  const seats = hands.map((_, i) => ({
    name: "Seat" + i,
    playerId: String(i + 1),
    balance: options.balance ?? 10000,
  }));
  const game = createTienLen(
    { stake: 10, practice: true, dutBa: options.dutBa },
    seats,
    () => {},
    null,
    () => hands,
    { first: options.first ?? 0, firstHand: options.firstHand === true },
  );
  t.after(() => game.stop());
  const state = () => game.snapshot(0);
  const act = (i, cards) =>
    game.answer(i, {
      id: game.id,
      serial: state().serial,
      action: cards ? "play" : "pass",
      cards,
    });
  game.start();
  return { game, state, act };
}
test("First deal requires 3♠, passing lasts until everyone else passes, winner leads next hand", (t) => {
  const { game, state, act } = fixture(
    t,
    [
      [2, 5],
      [0, 4, 9],
      [1, 3],
    ],
    { firstHand: true },
  );
  assert.equal(state().turn, 1);
  assert.equal(state().players[1].hand, undefined);
  assert.equal(game.snapshot(9).players[0].hand, undefined);
  assert.equal(act(1, [4]), false);
  assert.equal(act(1, [0]), true);
  assert.equal(act(2), true);
  assert.equal(act(0, [3]), false);
  assert.equal(act(0, [2]), true);
  assert.equal(act(1, [4]), true);
  assert.equal(state().turn, 0);
  assert.equal(act(2, [3]), false);
  assert.equal(act(0), true);
  assert.deepEqual(state().pile, []);
  assert.deepEqual(state().passed, []);
  assert.equal(state().turn, 1);
  assert.equal(act(1, [9]), true);
  assert.equal(state().result.winner, 1);
  const next = fixture(
    t,
    [
      [0, 1],
      [25, 27],
      [3, 6],
    ],
    { first: 1 },
  );
  assert.equal(next.state().turn, 1);
  assert.equal(next.act(1, [27]), true);
});
test("Only four consecutive pairs may interrupt after passing, last victim pays the full chain", (t) => {
  const three = pairs(0, 3),
    four = pairs(6, 4),
    q = quad(5);
  const { state, act } = fixture(t, [
    [4 * 4, 48],
    [...four, 40],
    [51, 42],
    [...three, ...q, 44],
  ]);
  assert.ok(act(0, [48]));
  assert.ok(act(1));
  assert.ok(!act(3, three));
  assert.ok(!act(3, q));
  assert.ok(act(2, [51]));
  assert.ok(act(3, three));
  assert.ok(!act(3, q));
  assert.equal(state().turn, 0);
  assert.ok(act(1, four));
  assert.equal(state().turn, 2);
  assert.deepEqual(state().cut, { from: 3, to: 1, multiple: 10 });
  assert.equal(state().transfers.length, 0);
  assert.ok(act(2));
  assert.ok(act(3));
  assert.ok(act(0));
  assert.equal(state().turn, 1);
  assert.deepEqual(state().transfers, [
    { from: 3, to: 1, multiple: 10, why: "cut", amount: 100 },
  ]);
  assert.ok(act(1, [40]));
  assert.equal(state().result.winner, 1);
});
test("Instant wins follow lead order including A–Q, 2–K and 3–A dragons", (t) => {
  for (const start of [11, 12, 0])
    assert.equal(rules.white([...run(start, 12), 1], false), "dragon");
  assert.equal(rules.white(quad(0), true), "threes");
  assert.equal(rules.white(quad(0), false), null);
  assert.equal(rules.white(quad(12), false), "twos");
  assert.equal(rules.white(pairs(0, 5)), "fiveRun");
  assert.equal(rules.white(pairs(4, 6)), "sixRun");
  assert.equal(rules.white([0, 2, 4, 6, 8, 12].flatMap(pair)), "sixPairs");
  const { state } = fixture(t, [quad(12), [8], pairs(4, 5)], { first: 1 });
  assert.equal(state().result.winner, 2);
  assert.deepEqual(
    state().players.map((p) => p.delta),
    [-390, -390, 780],
  );
});
test("A lone 3♠ finish doubles card payments including cóng but leaves special penalties unchanged", (t) => {
  const full = [1, 2, 4, 5, 10, 12, 13, 17, 20, 23, 25, 33, 51];
  const { state, act } = fixture(t, [[0], [7, 9], full], { dutBa: true });
  assert.ok(act(0, [0]));
  assert.deepEqual(
    state().players.map((p) => p.delta),
    [600, -40, -560],
  );
  assert.equal(state().result.reason, "dutBa");
  const off = fixture(t, [[0], [4, 48]]);
  assert.ok(off.act(0, [0]));
  assert.equal(off.state().players[0].delta, 40);
  const multi = fixture(
    t,
    [
      [0, 1],
      [4, 48],
    ],
    { dutBa: true },
  );
  assert.ok(multi.act(0, [0, 1]));
  assert.equal(multi.state().players[0].delta, 40);
});
test("Random complete hands for 2–4 players preserve 13 unique cards, terminate and conserve balances", () => {
  for (let count = 2; count <= 4; count++)
    for (let n = 0; n < 50; n++) {
      const hands = deal(count, true);
      assert.equal(new Set(hands.flat()).size, 13 * count);
      assert.ok(hands.flat().includes(0));
      assert.ok(hands.every((h) => h.length === 13));
      const game = createTienLen(
        { stake: 10, practice: true },
        hands.map(() => ({})),
        () => {},
        null,
        () => hands,
      );
      try {
        game.start();
        let steps = 0;
        while (!game.done) {
          const { turn, serial, opening, pile } = game.snapshot(0);
          const cards = rules.hint(
            game.snapshot(turn).players[turn].hand,
            pile,
            opening,
          );
          assert.ok(
            game.answer(turn, {
              id: game.id,
              serial,
              action: cards ? "play" : "pass",
              cards,
            }),
          );
          assert.ok(++steps <= 208);
        }
        assert.equal(
          game.snapshot(0).players.reduce((n, p) => n + p.delta, 0),
          0,
        );
      } finally {
        game.stop();
      }
    }
});
